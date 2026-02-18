<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);

header("Access-Control-Allow-Origin: https://internal-portal.csyam.com");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$response = ["status" => "error", "message" => "Unknown error"];

try {
    $baseDir = dirname(__DIR__) . '/uploads/';

    if (!isset($_FILES['file']) || !isset($_POST['type'])) {
        throw new Exception("必要なデータが送信されていません。");
    }

    $type = $_POST['type'];
    $targetDir = $baseDir . $type . '/';

    if (!is_dir($targetDir)) {
        if (!mkdir($targetDir, 0777, true)) {
            throw new Exception("フォルダの作成に失敗しました。権限を確認してください。");
        }
    }

    $file = $_FILES['file'];
    $fileName = time() . '_' . basename($file['name']);
    $targetFilePath = $targetDir . $fileName;

    if (move_uploaded_file($file['tmp_name'], $targetFilePath)) {
        $response = [
            "status" => "success",
            "url" => "https://internal-portal.csyam.com/uploads/" . $type . "/" . $fileName
        ];
    } else {
        throw new Exception("ファイルの移動に失敗しました。tmpフォルダの制限や権限を確認してください。");
    }
} catch (Exception $e) {
    $response = [
        "status" => "error",
        "message" => $e->getMessage()
    ];
}

echo json_encode($response);
