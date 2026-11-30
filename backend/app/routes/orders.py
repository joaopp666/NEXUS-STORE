
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.order_item import OrderItem
from app.schemas.order import OrderCreate, OrderResponse, OrderStatusUpdate


router = APIRouter(prefix="/orders", tags=["Pedidos"])


# Regras oficiais dos cupons cadastrados na loja.
COUPONS = {
    "NEXUS10": {
        "type": "percent",
        "value": Decimal("10"),
        "min_subtotal": Decimal("0"),
    },
    "BEMVINDO50": {
        "type": "fixed",
        "value": Decimal("50"),
        "min_subtotal": Decimal("300"),
    },
    "TECH15": {
        "type": "percent",
        "value": Decimal("15"),
        "min_subtotal": Decimal("1000"),
    },
}


# Transições permitidas no fluxo de pedidos.
STATUS_TRANSITIONS = {
    "awaiting_payment": ["payment_approved", "cancelled"],
    "payment_approved": ["preparing", "cancelled"],
    "preparing": ["shipped", "cancelled"],
    "shipped": ["delivered"],
    "delivered": [],
    "cancelled": [],
}


def round_money(value):
    return Decimal(value).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def calculate_discount(subtotal, coupon_code):
    if not coupon_code:
        return Decimal("0.00"), None

    code = coupon_code.strip().upper()
    coupon = COUPONS.get(code)

    if not coupon:
        raise HTTPException(
            status_code=400,
            detail="Cupom inexistente ou inválido."
        )

    if subtotal < coupon["min_subtotal"]:
        raise HTTPException(
            status_code=400,
            detail="O valor mínimo para utilizar este cupom não foi atingido."
        )

    if coupon["type"] == "percent":
        discount = subtotal * coupon["value"] / Decimal("100")
    else:
        discount = coupon["value"]

    discount = min(round_money(discount), subtotal)

    return discount, code


def validate_address(address):
    required_fields = [
        "street",
        "number",
        "district",
        "city",
        "state",
        "zip",
    ]

    for field in required_fields:
        value = address.get(field)

        if value is None or not str(value).strip():
            raise HTTPException(
                status_code=400,
                detail=f"Campo obrigatório do endereço: {field}."
            )


def add_history(order, new_status):
    order.history = list(order.history or [])

    order.history.append({
        "status": new_status,
        "at": datetime.now(timezone.utc).isoformat(),
    })


def change_order_status(order, new_status, db):
    if new_status not in STATUS_TRANSITIONS.get(order.status, []):
        raise HTTPException(
            status_code=400,
            detail="Essa mudança de status não é permitida."
        )

    if new_status == "cancelled" and order.stock_deducted:
        for item in order.items:
            if item.product_id is not None:
                product = (
                    db.query(Product)
                    .filter(Product.id == item.product_id)
                    .with_for_update()
                    .first()
                )

                if product:
                    product.stock += item.quantity

        order.stock_deducted = False

    order.status = new_status
    add_history(order, new_status)


@router.post(
    "/",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED
)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        if current_user.role != "customer":
            raise HTTPException(
                status_code=403,
                detail="Somente clientes podem realizar compras."
            )

        validate_address(order_data.address)

        product_ids = [
            item.product_id for item in order_data.items
        ]

        if len(product_ids) != len(set(product_ids)):
            raise HTTPException(
                status_code=400,
                detail="Não envie o mesmo produto mais de uma vez."
            )

        products = {}

        for item in order_data.items:
            product = (
                db.query(Product)
                .filter(
                    Product.id == item.product_id,
                    Product.is_active.is_(True)
                )
                .with_for_update()
                .first()
            )

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail=f"Produto {item.product_id} não encontrado."
                )

            if product.stock < item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Estoque insuficiente para {product.name}."
                )

            products[item.product_id] = product

        subtotal = sum(
            (
                products[item.product_id].price * item.quantity
                for item in order_data.items
            ),
            Decimal("0.00")
        )

        subtotal = round_money(subtotal)

        discount, coupon_code = calculate_discount(
            subtotal,
            order_data.coupon_code
        )

        total = round_money(subtotal - discount)

        initial_status = (
            "payment_approved"
            if order_data.payment_method == "credit_card"
            else "awaiting_payment"
        )

        new_order = Order(
            user_id=current_user.id,
            subtotal=subtotal,
            discount=discount,
            coupon_code=coupon_code,
            total=total,
            payment_method=order_data.payment_method,
            address=order_data.address,
            status=initial_status,
            history=[{
                "status": initial_status,
                "at": datetime.now(timezone.utc).isoformat(),
            }],
            stock_deducted=True,
        )

        db.add(new_order)
        db.flush()

        for item in order_data.items:
            product = products[item.product_id]
            unit_price = product.price
            item_subtotal = round_money(unit_price * item.quantity)

            order_item = OrderItem(
                order_id=new_order.id,
                product_id=product.id,
                product_name=product.name,
                unit_price=unit_price,
                quantity=item.quantity,
                subtotal=item_subtotal,
            )

            product.stock -= item.quantity
            db.add(order_item)

        db.commit()
        db.refresh(new_order)

        return new_order

    except Exception:
        db.rollback()
        raise


@router.get("/my", response_model=list[OrderResponse])
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/", response_model=list[OrderResponse])
def get_all_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Apenas administradores podem consultar todos os pedidos."
        )

    return (
        db.query(Order)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).filter(Order.id == order_id).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Pedido não encontrado."
        )

    if current_user.role != "admin" and order.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Você não tem permissão para consultar este pedido."
        )

    return order


@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    status_data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        if current_user.role != "admin":
            raise HTTPException(
                status_code=403,
                detail="Apenas administradores podem atualizar pedidos."
            )

        order = (
            db.query(Order)
            .filter(Order.id == order_id)
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Pedido não encontrado."
            )

        change_order_status(order, status_data.status, db)

        db.commit()
        db.refresh(order)

        return order

    except Exception:
        db.rollback()
        raise


@router.patch("/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        order = (
            db.query(Order)
            .filter(Order.id == order_id)
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Pedido não encontrado."
            )

        if current_user.role != "admin" and order.user_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail="Você não tem permissão para cancelar este pedido."
            )

        change_order_status(order, "cancelled", db)

        db.commit()
        db.refresh(order)

        return order

    except Exception:
        db.rollback()
        raise
