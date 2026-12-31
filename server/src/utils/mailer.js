import { config, isProd } from "../config.js";

/**
 * Sends the campus verification mail. Without SMTP credentials the message is
 * written to the server console and the token is returned to the caller so the
 * flow stays testable on a laptop.
 */
export async function sendVerificationEmail({ to, name, token }) {
  const link = `${config.clientOrigins[0]}/verify-email?token=${token}`;
  const subject = "Verify your KitaabExchange campus email";
  const body = [
    `Hi ${name},`,
    "",
    "Confirm your college email to unlock selling books and uploading notes on KitaabExchange.",
    "",
    link,
    "",
    "The link stays valid for 24 hours.",
    "If you did not create this account you can ignore this mail."
  ].join("\n");

  if (!config.smtp.host) {
    console.log("\n--- KitaabExchange verification mail (console transport) ---");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(body);
    console.log("-----------------------------------------------------------\n");
    return { delivered: false, link, token };
  }

  try {
    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.default.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined
    });
    await transporter.sendMail({ from: config.mailFrom, to, subject, text: body });
    return { delivered: true };
  } catch (error) {
    console.error("[mail] could not send verification mail:", error.message);
    if (!isProd) return { delivered: false, link, token };
    return { delivered: false };
  }
}
