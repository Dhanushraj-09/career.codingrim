# Gmail SMTP Setup Instructions

To enable OTP emails in FXI Global Career, follows these steps to get a Gmail App Password:

1.  **Enable 2-Step Verification**:
    - Go to your [Google Account](https://myaccount.google.com/).
    - Select **Security**.
    - Under "Signing in to Google," select **2-Step Verification** and follow the steps to enable it.

2.  **Generate App Password**:
    - Still in the **Security** tab, search for **App passwords** in the search bar at the top.
    - Select **App passwords**.
    - Provide a name (e.g., "FXI Global Career") and click **Create**.
    - Copy the **16-character password** displayed in the yellow bar.

3.  **Configure FXI Global Career**:
    - Open `config/config.php`.
    - Set `SMTP_USER` to your full Gmail address.
    - Set `SMTP_PASS` to the 16-character App Password you just generated (without spaces).
    - Ensure `DEV_MODE` is set to `false` to start sending real emails.

```php
// Example configuration in config/config.php
define('SMTP_USER', 'your-email@gmail.com');
define('SMTP_PASS', 'abcdefghijklmnop');
define('DEV_MODE', false);
```

> [!WARNING]
> Never share your App Password or check it into public version control.
