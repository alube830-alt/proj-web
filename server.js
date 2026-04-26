const express = require("express");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(express.json());
app.use(cors());
app.use(express.static("public"));


// 🔐 Generate M-Pesa Token
async function getAccessToken() {
    const auth = Buffer.from(
        process.env.CONSUMER_KEY + ":" + process.env.CONSUMER_SECRET
    ).toString("base64");

    const response = await axios.get(
        "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
        {
            headers: {
                Authorization: Basic ${auth}
            }
        }
    );

    return response.data.access_token;
}


// 💰 STK Push
app.post("/api/pay", async (req, res) => {
    const { phone, amount } = req.body;

    try {
        const token = await getAccessToken();

        const timestamp = new Date()
            .toISOString()
            .replace(/[-:.TZ]/g, "")
            .slice(0, 14);

        const password = Buffer.from(
            process.env.BUSINESS_SHORT_CODE +
            process.env.PASSKEY +
            timestamp
        ).toString("base64");

        await axios.post(
            "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
            {
                BusinessShortCode: process.env.BUSINESS_SHORT_CODE,
                Password: password,
                Timestamp: timestamp,
                TransactionType: "CustomerPayBillOnline",
                Amount: amount,
                PartyA: phone,
                PartyB: process.env.BUSINESS_SHORT_CODE,
                PhoneNumber: phone,
                CallBackURL: process.env.CALLBACK_URL,
                AccountReference: "KiptooBrian",
                TransactionDesc: "Payment"
            },
            {
                headers: {
                    Authorization: Bearer ${token}
                }
            }
        );

        res.json({ message: "STK Push sent. Check your phone." });

    } catch (error) {
        console.error(error.response?.data || error.message);
        res.status(500).json({ message: "Payment failed" });
    }
});


// 📩 Callback
app.post("/callback", (req, res) => {
    console.log("M-Pesa Callback:", req.body);
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});


// 🚀 Start Server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(Server running on http://localhost:${PORT});
});