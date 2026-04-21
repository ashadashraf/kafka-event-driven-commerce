import { eq } from "drizzle-orm";
import { DB } from "../db/db.connection";
import { Cart, CartLineItem, cartLineItems, carts } from "../db/schema";
import { NotFoundError } from "../utils";
import { CartWithLineItems } from "../dto/cartRequest.dto";

// declare repository type
export type CartRepositoryType = {
    createCart: (customerId: number, lineItems: CartLineItem) => Promise<number>;
    findCart: (id: number) => Promise<CartWithLineItems>;
    updateCart: (id: number, qty: number) => Promise<CartLineItem>;
    deleteCart: (id: number) => Promise<Boolean>;
    clearCartData: (id: number) => Promise<Boolean>;
    findCartLineItem: (id: number) => Promise<CartLineItem>;
    findCartByProductId: (customerId: number, productId: number) => Promise<CartLineItem>;
};

const createCart = async (
    customerId: number,
    { itemName, price, productId, qty, variant }: CartLineItem
): Promise<number> => {
    const result = await DB.insert(carts)
        .values({
            customerId: customerId,
        })
        .returning()
        .onConflictDoUpdate({
            target: carts.customerId,
            set: { updatedAt: new Date() },
        });

    const [{ id }] = result;

    if (id > 0) {
        await DB.insert(cartLineItems).values({
            cartId: id,
            productId: productId,
            itemName: itemName,
            price: price,
            qty: qty,
            variant: variant,
        });
    }
    return id;
};

const findCart = async (id: number): Promise<CartWithLineItems> => {
    const cart = await DB.query.carts.findFirst({
        where: (carts, { eq }) => eq(carts.customerId, id),
        with: {
            lineItems: true
        },
    });

    if (!cart) {
        throw new NotFoundError("cart not found");
    }
    console.log(cart);

    return cart;
};

const updateCart = async (id: number, qty: number): Promise<CartLineItem> => {
    const [cartLineItem] = await DB.update(cartLineItems)
        .set({
            qty: qty,
        })
        .where(eq(cartLineItems.id, id))
        .returning();
    return cartLineItem;
};

const deleteCart = async (id: number): Promise<boolean> => {
    await DB.delete(cartLineItems).where(eq(cartLineItems.id, id)).returning();
    return true;
};

const clearCartData = async (id: number): Promise<boolean> => {
    await DB.delete(carts).where(eq(carts.customerId, id)).returning();
    return true;
}

const findCartLineItem = async (id: number): Promise<CartLineItem> => {
    const cartLineItem = await DB.query.cartLineItems.findFirst({
        where: (cartLineItems, { eq }) => eq(cartLineItems.id, id)
    });

    if (!cartLineItem) {
        throw new NotFoundError("cart item not found");
    }

    return cartLineItem;
};

const findCartByProductId = async (customerId: number, productId: number): Promise<CartLineItem> => {
    const cart = await DB.query.carts.findFirst({
        where: (carts, { eq }) => eq(carts.customerId, customerId),
        with: {
            lineItems: true,
        }
    });

    const lineItem = cart?.lineItems.find((item) => item.productId === productId);

    return lineItem as CartLineItem;
}

export const CartRepository: CartRepositoryType = {
    createCart,
    findCart,
    updateCart,
    deleteCart,
    clearCartData,
    findCartLineItem,
    findCartByProductId,
};