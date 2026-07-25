const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true
        },
        description: {
            type: String,
            required: true
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        discountPercent: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },
        images: [
            {
                url: { type: String, required: true },
                publicId: { type: String, required: true }
            }
        ],
        sizes: [
            {
                type: String,
                trim: true
            }
        ],
        colors: [
            {
                type: String,
                trim: true
            }
        ],
        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },
        isNew: {
            type: Boolean,
            default: false
        },
        isFeatured: {
            type: Boolean,
            default: false
        },
        soldOut: {
            type: Boolean,
            default: false
        },
        views: {
            type: Number,
            default: 0
        },
        purchaseCount: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

productSchema.virtual("finalPrice").get(function () {
    if (!this.discountPercent) return this.price;
    return Math.round(this.price * (1 - this.discountPercent / 100) * 100) / 100;
});

productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

productSchema.pre("save", function (next) {
    this.soldOut = this.stock <= 0;
    next();
});

productSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);
