<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

$json = file_get_contents("php://input");
$data = json_decode($json, true);

error_log("Received data: " . print_r($data, true));

if (!$data || !isset($data['to']) || !isset($data['subject']) || !isset($data['body'])) {
    echo json_encode(["status" => "error", "message" => "Invalid data"]);
    exit;
}

$smtp_host = "sv12146.xserver.jp";
$smtp_user = "notice@internal-portal.csyam.com";
$smtp_pass = "LEoa%z3*}/-|";
$from_email = "notice@internal-portal.csyam.com";
$from_name = "社内周知ポータル";

mb_language("Japanese");
mb_internal_encoding("UTF-8");

$subject = mb_encode_header_utf8($data['subject']);
$body = $data['body'];

$headers = "From: " . mb_encode_header_utf8($from_name) . " <{$from_email}>\r\n";
$headers .= "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

$success_count = 0;
foreach ($data['to'] as $to) {
    // ★重要：第5引数に "-f 送信元アドレス" を追加（エックスサーバーの推奨設定）
    if (mb_send_mail($to, $subject, $body, $headers, "-f " . $from_email)) {
        $success_count++;
    }
}

echo json_encode(["status" => "success", "count" => $success_count]);
