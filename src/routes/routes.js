const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const previewController = require('../controllers/previewController');

// 仅表示 HTTP 服务存活，不检查微信网络、密钥或上传能力。
router.get('/health', (req, res) => {
    res.status(200).json({state: true, message: '服务正常', data: {}});
});

router.post('/upload', uploadController.upload);
router.post('/preview', previewController.preview);

module.exports = router;
