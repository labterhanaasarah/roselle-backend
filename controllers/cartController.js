const Cart = require("../models/Cart");
const Product = require("../models/Product");

async function getCart(req, res, next) {
    try {
        let cart = await Cart.findOne({ user: req.user._id }).populate("items.product", "name price images finalPrice stock");
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        }
        res.json(cart);
    } catch (error) {
        next(error);
    }
}

async function addToCart(req, res, next) {
    try {
        const { productId, quantity = 1, size, color } = req.body;

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }
        if (product.soldOut || product.stock < quantity) {
            return res.status(400).json({ message: "Not enough stock available." });
        }

        let cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            cart = await Cart.create({ user: req.user._id, items: [] });
        }

        const existingItem = cart.items.find(
            (item) => item.product.toString() === productId && item.size === size && item.color === color
        );

        if (existingItem) {
            existingItem.quantity += Number(quantity);
        } else {
            cart.items.push({
                product: productId,
                quantity,
                size,
                color,
                priceAtAdd: product.finalPrice
            });
        }

        await cart.save();
        res.status(201).json(cart);
    } catch (error) {
        next(error);
    }
}

async function updateCartItem(req, res, next) {
    try {
        const { quantity } = req.body;
        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        const item = cart.items.id(req.params.itemId);
        if (!item) {
            return res.status(404).json({ message: "Cart item not found." });
        }

        if (quantity < 1) {
            return res.status(400).json({ message: "Quantity must be at least 1." });
        }

        item.quantity = quantity;
        await cart.save();
        res.json(cart);
    } catch (error) {
        next(error);
    }
}

async function removeFromCart(req, res, next) {
    try {
        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found." });
        }

        cart.items = cart.items.filter((item) => item._id.toString() !== req.params.itemId);
        await cart.save();
        res.json(cart);
    } catch (error) {
        next(error);
    }
}

async function clearCart(req, res, next) {
    try {
        const cart = await Cart.findOne({ user: req.user._id });
        if (cart) {
            cart.items = [];
            await cart.save();
        }
        res.json({ message: "Cart cleared." });
    } catch (error) {
        next(error);
    }
}

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
