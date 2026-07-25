const Category = require("../models/Category");

function slugify(text) {
    return text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
}

async function createCategory(req, res, next) {
    try {
        const { name, description } = req.body;
        if (!name) {
            return res.status(400).json({ message: "Category name is required." });
        }

        const category = await Category.create({
            name,
            slug: slugify(name),
            description
        });

        res.status(201).json(category);
    } catch (error) {
        next(error);
    }
}

async function getCategories(req, res, next) {
    try {
        const categories = await Category.find().sort({ name: 1 });
        res.json(categories);
    } catch (error) {
        next(error);
    }
}

async function updateCategory(req, res, next) {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ message: "Category not found." });
        }

        if (req.body.name) {
            category.name = req.body.name;
            category.slug = slugify(req.body.name);
        }
        if (req.body.description !== undefined) category.description = req.body.description;

        await category.save();
        res.json(category);
    } catch (error) {
        next(error);
    }
}

async function deleteCategory(req, res, next) {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({ message: "Category not found." });
        }
        await category.deleteOne();
        res.json({ message: "Category deleted." });
    } catch (error) {
        next(error);
    }
}

module.exports = { createCategory, getCategories, updateCategory, deleteCategory };
