const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");

async function getWishlist(req, res, next) {
    try {
        let wishlist = await Wishlist.findOne({ user: req.user._id }).populate("products", "name price images finalPrice soldOut");
        if (!wishlist) {
            wishlist = await Wishlist.create({ user: req.user._id, products: [] });
        }
        res.json(wishlist);
    } catch (error) {
        next(error);
    }
}

async function addToWishlist(req, res, next) {
    try {
        const { productId } = req.body;

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        let wishlist = await Wishlist.findOne({ user: req.user._id });
        if (!wishlist) {
            wishlist = await Wishlist.create({ user: req.user._id, products: [] });
        }

        if (!wishlist.products.includes(productId)) {
            wishlist.products.push(productId);
            await wishlist.save();
        }

        res.status(201).json(wishlist);
    } catch (error) {
        next(error);
    }
}

async function removeFromWishlist(req, res, next) {
    try {
        const wishlist = await Wishlist.findOne({ user: req.user._id });
        if (!wishlist) {
            return res.status(404).json({ message: "Wishlist not found." });
        }

        wishlist.products = wishlist.products.filter((id) => id.toString() !== req.params.productId);
        await wishlist.save();
        res.json(wishlist);
    } catch (error) {
        next(error);
    }
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
