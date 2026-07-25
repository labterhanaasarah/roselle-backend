const express = require("express");
const router = express.Router();
const {
    createProduct,
    updateProduct,
    deleteProduct,
    deleteProductImage,
    getProducts,
    getProductBySlug
} = require("../controllers/productController");
const { protect, adminOnly } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.get("/", getProducts);
router.get("/:slug", getProductBySlug);

router.post("/", protect, adminOnly, upload.array("images", 6), createProduct);
router.put("/:id", protect, adminOnly, upload.array("images", 6), updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);
router.post("/:id/remove-image", protect, adminOnly, deleteProductImage);

module.exports = router;
