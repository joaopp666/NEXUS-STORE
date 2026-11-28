
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.order_item import OrderItem
from app.schemas.order import OrderCreate, OrderResponse

router = APIRouter(prefix="/orders", tags=["Pedidos"])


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
        product_ids = [item.product_id for item in order_data.items]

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
                    Product.is_active == True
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

        total = sum(
            products[item.product_id].price * item.quantity
            for item in order_data.items
        )

        new_order = Order(
            user_id=current_user.id,
            total=total,
            status="pending"
        )

        db.add(new_order)
        db.flush()

        for item in order_data.items:
            product = products[item.product_id]

            subtotal = product.price * item.quantity

            order_item = OrderItem(
                order_id=new_order.id,
                product_id=product.id,
                product_name=product.name,
                unit_price=product.price,
                quantity=item.quantity,
                subtotal=subtotal
            )

            product.stock -= item.quantity
            db.add(order_item)

        db.commit()
        db.refresh(new_order)

        return new_order

    except Exception:
        db.rollback()
        raise
