<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/PHPMailer/Exception.php';
require_once __DIR__ . '/PHPMailer/PHPMailer.php';
require_once __DIR__ . '/PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

/**
 * Send OTP to email
 */
function sendOTP($email, $otp) {
    $subject = "FXI Global Career OTP Code - $otp";
    $body = getOTPEmailBody($otp);
    
    if (DEV_MODE) {
        // In dev mode, log OTP (it'll also be returned in API response)
        error_log("FXI Global Career OTP for $email: $otp");
        return true;
    }
    
    return sendEmail($email, $subject, $body);
}

/**
 * Send email notification to student
 */
function sendNotificationEmail($email, $name, $subject, $message) {
    $body = getNotificationEmailBody($name, $subject, $message);
    
    if (DEV_MODE) {
        error_log("FXI Global Career Email to $email: $subject");
        return true;
    }
    
    return sendEmail($email, $subject, $body);
}

/**
 * Send selection notification email
 */
function sendSelectionEmail($email, $name, $jobTitle, $company) {
    $db = getDB();
    $stmt = $db->prepare("SELECT body, subject FROM email_templates WHERE name = 'application_selected' AND is_active = 1");
    $stmt->execute();
    $template = $stmt->fetch();
    
    if ($template) {
        $body = str_replace(
            ['{{name}}', '{{job_title}}', '{{company}}'],
            [$name, $jobTitle, $company],
            $template['body']
        );
        $subject = str_replace(
            ['{{name}}', '{{job_title}}', '{{company}}'],
            [$name, $jobTitle, $company],
            $template['subject']
        );
    } else {
        $subject = "Congratulations! You've been selected - $jobTitle";
        $body = "<p>Hi $name,</p><p>You have been selected for $jobTitle at $company!</p>";
    }
    
    if (DEV_MODE) {
        error_log("FXI Global Career Selection Email to $email: $subject");
        return true;
    }
    
    return sendEmail($email, $subject, $body);
}

/**
 * Send shortlisted notification email
 */
function sendShortlistedEmail($email, $name, $jobTitle, $company) {
    $db = getDB();
    $stmt = $db->prepare("SELECT body, subject FROM email_templates WHERE name = 'application_shortlisted' AND is_active = 1");
    $stmt->execute();
    $template = $stmt->fetch();
    
    if ($template) {
        $body = str_replace(
            ['{{name}}', '{{job_title}}', '{{company}}'],
            [$name, $jobTitle, $company],
            $template['body']
        );
        $subject = str_replace(
            ['{{name}}', '{{job_title}}', '{{company}}'],
            [$name, $jobTitle, $company],
            $template['subject']
        );
    } else {
        $subject = "You have been shortlisted! - $jobTitle";
        $body = "<p>Hi $name,</p><p>Great news! You have been shortlisted for $jobTitle at $company.</p>";
    }
    
    if (DEV_MODE) {
        error_log("FXI Global Career Shortlisted Email to $email: $subject");
        return true;
    }
    
    return sendEmail($email, $subject, $body);
}

/**
 * Core email sender using mail()
 */
function sendEmail($to, $subject, $htmlBody) {
    if (DEV_MODE) {
        error_log("Dev Mode: Email to $to: $subject");
        return true;
    }

    $mail = new PHPMailer(true);

    try {
        // Server settings
        $mail->isSMTP();
        $mail->Host       = SMTP_HOST;
        $mail->SMTPAuth   = true;
        $mail->Username   = SMTP_USER;
        $mail->Password   = SMTP_PASS;
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = SMTP_PORT;

        // Recipients
        $mail->setFrom(SMTP_USER, APP_NAME);
        $mail->addAddress($to);

        // Content
        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body    = $htmlBody;
        $mail->AltBody = strip_tags($htmlBody);

        $mail->send();
        return true;
    } catch (Exception $e) {
        error_log("Mailer Error: {$mail->ErrorInfo}");
        return false;
    }
}

/**
 * OTP Email HTML Body
 */
function getOTPEmailBody($otp) {
    return '
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:30px;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);border-radius:16px;">
        <div style="background:white;border-radius:12px;padding:30px;text-align:center;">
            <h2 style="color:#6366f1;margin-bottom:10px;">🎓 FXI Global Career</h2>
            <p style="color:#64748b;margin-bottom:20px;">Your verification code is:</p>
            <div style="background:#f1f5f9;border-radius:8px;padding:20px;margin:20px 0;">
                <h1 style="color:#6366f1;font-size:36px;letter-spacing:8px;margin:0;">' . $otp . '</h1>
            </div>
            <p style="color:#94a3b8;font-size:13px;">This code expires in 10 minutes. Do not share it with anyone.</p>
        </div>
    </div>';
}

/**
 * Notification Email HTML Body
 */
function getNotificationEmailBody($name, $title, $message) {
    return '
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:30px;background:#f8fafc;border-radius:16px;">
        <div style="background:white;border-radius:12px;padding:30px;">
            <h2 style="color:#6366f1;margin-bottom:5px;">🎓 FXI Global Career</h2>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:15px 0;">
            <p>Hi <strong>' . htmlspecialchars($name) . '</strong>,</p>
            <h3 style="color:#334155;">' . htmlspecialchars($title) . '</h3>
            <p style="color:#475569;line-height:1.6;">' . nl2br(htmlspecialchars($message)) . '</p>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:15px 0;">
            <p style="color:#94a3b8;font-size:12px;">— FXI Global Career Team</p>
        </div>
    </div>';
}
