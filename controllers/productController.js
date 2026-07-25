const Product = require("../models/Product");
const cloudinary = require("../config/cloudinary");

function slugify(text) {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
}

async function uploadImages(files) {
    const uploads = files.map(
        (file) =>
            new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { folder: "roselle-algerie/products" },
                    (error, result) => {
                        if (error) return reject(error);
                        resolve({ url: result.secure_url, publicId: result.public_id });
                    }
                );
                stream.end(file.buffer);
            })
    );
    return Promise.all(uploads);
}

async function createProduct(req, res, next) {
    try {
        const { name, description, category, price, discountPercent, sizes, colors, stock, isNew, isFeatured } = req.body;

        if (!name || !description || !category || !price) {
            return res.status(400).json({ message: "Name, description, category, and price are required." });
        }

        let images = [];
        if (req.files && req.files.length > 0) {
            images = await uploadImages(req.files);
        }

        const product = await Product.create({
            name,
            slug: slugify(name) + "-" + Date.now().toString().slice(-5),
            description,
            category,
            price,
            discountPercent: discountPercent || 0,
            images,
            sizes: sizes ? JSON.parse(sizes) : [],
            colors: colors ? JSON.parse(colors) : [],
            stock: stock || 0,
            isNew: isNew === "true" || isNew === true,
            isFeatured: isFeatured === "true" || isFeatured === true
        });

        res.status(201).json(product);
    } catch (error) {
        next(error);
    }
}

async function updateProduct(req, res, next) {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        const fields = ["name", "description", "category", "price", "discountPercent", "stock", "isNew", "isFeatured"];
        fields.forEach((field) => {
            if (req.body[field] !== undefined) product[field] = req.body[field];
        });

        if (req.body.sizes) product.sizes = JSON.parse(req.body.sizes);
        if (req.body.colors) product.colors = JSON.parse(req.body.colors);

        if (req.files && req.files.length > 0) {
            const newImages = await uploadImages(req.files);
            product.images = [...product.images, ...newImages];
        }

        await product.save();
        res.json(product);
    } catch (error) {
        next(error);
    }
}

async function deleteProductImage(req, res, next) {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        const { publicId } = req.body;
        await cloudinary.uploader.destroy(publicId);
        product.images = product.images.filter((img) => img.publicId !== publicId);
        await product.save();

        res.json(product);
    } catch (error) {
        next(error);
    }
}

async function deleteProduct(req, res, next) {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        for (const img of product.images) {
            await cloudinary.uploader.destroy(img.publicId).catch(() => {});
        }

        await product.deleteOne();
        res.json({ message: "Product deleted." });
    } catch (error) {
        next(error);
    }
}

async function getProducts(req, res, next) {
    try {
        const {
            search,
            category,
            color,
            size,
            minPrice,
            maxPrice,
            isNew,
            isFeatured,
            sort,
            page = 1,
            limit = 12
        } = req.query;

        const query = {};

        if (search) query.$text = { $search: search };
        if (category) query.category = category;
        if (color) query.colors = color;
        if (size) query.sizes = size;
        if (isNew) query.isNew = isNew === "true";
        if (isFeatured) query.isFeatured = isFeatured === "true";
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        let sortOption = { createdAt: -1 };
        if (sort === "price-asc") sortOption = { price: 1 };
        if (sort === "price-desc") sortOption = { price: -1 };
        if (sort === "best-selling") sortOption = { purchaseCount: -1 };

        const skip = (Number(page) - 1) * Number(limit);

        const [products, total] = await Promise.all([
            Product.find(query).populate("category", "name slug").sort(sortOption).skip(skip).limit(Number(limit)),
            Product.countDocuments(query)
        ]);

        res.json({
            products,
            total,
            page: Number(page),
            totalPages: Math.ceil(total / Number(limit))
        });
    } catch (error) {
        next(error);
    }
}

async function getProductBySlug(req, res, next) {
    try {
        const product = await Product.findOne({ slug: req.params.slug }).populate("category", "name slug");
        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        product.views += 1;
        await product.save();

        res.json(product);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    createProduct,
    updateProduct,
    deleteProduct,
    deleteProductImage,
    getProducts,
    getProductBySlug
};
