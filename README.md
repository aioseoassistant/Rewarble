# Rewarble Management Web App

A comprehensive Next.js web application for managing Rewarble vouchers, balance, and payouts. Built for Azure App Service deployment.

## Features

### 💰 Redeem Tab
- 📤 **CSV Upload**: Upload a CSV file containing Rewarble voucher codes
- 🔄 **Bulk Processing**: Automatically process multiple codes with real-time progress tracking
- 📊 **Results Dashboard**: View detailed results with success/failure statistics
- 💾 **Export Results**: Download redemption results as CSV for record-keeping

### 💳 Balance Tab
- 📈 **Account Balance**: View your current Rewarble balance in real-time
- 🔄 **Auto-Refresh**: Automatically updates balance information
- 📊 **Balance Insights**: See currency and account details

### 💸 Payout Tab
- 🏦 **Bank Transfers**: Send money to bank accounts, PayPal, and more
- 💱 **Fee Calculation**: Real-time fee preview before confirming payout
- 🎯 **Dynamic Fields**: Flexible recipient detail entry (IBAN, BIC, account ID, etc.)
- ✅ **Validation**: Built-in min/max amount validation per product

### 🔒 Security & More
- **Secure**: API keys stored server-side, never exposed to the browser
- 🧪 **Test Mode**: Built-in test mode for safe development and testing
- 🌓 **Dark Mode**: Automatic dark mode support
- 📱 **Responsive**: Works on desktop, tablet, and mobile devices

## Prerequisites

- Node.js 18 or higher
- npm or pnpm
- Rewarble Client API key (account must have ≥ €500 lifetime deposits)
- Azure subscription (for deployment)

## Local Development Setup

### 1. Clone and Install

```bash
cd rewarble-bulk-redeem
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
REWARBLE_API_BASE=https://api.rewarble.com/client/1.00
REWARBLE_API_KEY=your_api_key_here
REWARBLE_TEST_MODE=true
```

**Important**:
- Never commit your actual API key to version control
- Use `.env.local` for local development (already in `.gitignore`)
- Set `REWARBLE_TEST_MODE=true` for testing (safe responses, nothing executed)
- Set `REWARBLE_TEST_MODE=false` for production redemptions

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## CSV File Format

The app accepts CSV files with the following formats:

### Option 1: With Header Row
```csv
code
ABC123DEF456
GHI789JKL012
MNO345PQR678
```

### Option 2: Simple List (No Header)
```csv
ABC123DEF456
GHI789JKL012
MNO345PQR678
```

### Option 3: Multiple Columns (uses "code" column or first column)
```csv
code,description,date
ABC123DEF456,Customer Reward,2024-01-15
GHI789JKL012,Promotion,2024-01-16
```

**Requirements**:
- Codes must be at least 8 characters long
- Empty lines and duplicate codes are automatically filtered
- Column name "code" or "voucher" is recognized (case-insensitive)

## Usage

### Redeem Tab (Bulk Code Redemption)

1. **Upload CSV**: Click the upload area and select your CSV file
2. **Review Codes**: The app will display how many valid codes were found
3. **Start Redemption**: Click "Start Redemption" to begin processing
4. **Monitor Progress**: Watch real-time progress with a progress bar
5. **View Results**: See detailed results in a table format with:
   - Success/failure status
   - Transaction IDs
   - Updated balance
   - Error messages (if any)
6. **Export Results**: Click "Export Results" to download a CSV report
7. **Reset**: Click "Reset" to process another batch

### Balance Tab

1. **View Balance**: Automatically loads your current account balance
2. **Refresh**: Click "Refresh" to update balance information
3. **Currency Info**: See your balance displayed in the appropriate currency

### Payout Tab

1. **Select Destination**: Choose from available payout options (bank transfers, PayPal, etc.)
2. **Enter Amount**: Specify the amount within the allowed min/max range
3. **Add Recipient Details**:
   - Click "+ Add Field" to add required information
   - Common fields: `accountId`, `iban`, `bic`, `email`, `phone`, etc.
   - Required fields vary by destination
4. **Preview Fees**: See the fee breakdown (subtotal, fees, total) automatically
5. **Send Payout**: Click "Send Payout" to execute the transfer
6. **Confirmation**: Receive transaction ID and updated balance

## Deploying to Azure

### Option 1: Azure Portal Deployment

#### Step 1: Build the Application

```bash
npm run build
```

#### Step 2: Create Azure App Service

1. Go to [Azure Portal](https://portal.azure.com)
2. Create a new **App Service**:
   - **Name**: Choose a unique name (e.g., `rewarble-bulk-redeem`)
   - **Runtime Stack**: Node 18 LTS or higher
   - **Region**: Choose your preferred region
   - **Pricing Plan**: B1 Basic or higher recommended

#### Step 3: Configure Application Settings

In your App Service, go to **Configuration** → **Application settings** and add:

```
REWARBLE_API_BASE = https://api.rewarble.com/client/1.00
REWARBLE_API_KEY = your_actual_api_key_here
REWARBLE_TEST_MODE = false
```

**Security Tip**: Consider restricting the API key via IP allowlist to your Azure App Service's outbound IP addresses.

#### Step 4: Deploy via GitHub Actions

1. In Azure Portal, go to your App Service → **Deployment Center**
2. Select **GitHub** as the source
3. Authorize and select your repository
4. Azure will automatically create a GitHub Actions workflow
5. Push your code to trigger automatic deployment

#### Step 5: Deploy via Local Git

```bash
# Add Azure remote
az webapp deployment source config-local-git --name rewarble-bulk-redeem --resource-group YourResourceGroup

# Get deployment URL
az webapp deployment list-publishing-credentials --name rewarble-bulk-redeem --resource-group YourResourceGroup

# Add remote and push
git remote add azure <deployment-url>
git push azure main
```

#### Step 6: Deploy via ZIP

```bash
# Build the app
npm run build

# Create deployment package
zip -r deploy.zip .next node_modules package.json package-lock.json web.config

# Deploy using Azure CLI
az webapp deployment source config-zip --resource-group YourResourceGroup --name rewarble-bulk-redeem --src deploy.zip
```

### Option 2: Azure CLI Deployment

```bash
# Login to Azure
az login

# Create resource group
az group create --name rewarble-rg --location eastus

# Create App Service plan
az appservice plan create --name rewarble-plan --resource-group rewarble-rg --sku B1 --is-linux

# Create web app
az webapp create --resource-group rewarble-rg --plan rewarble-plan --name rewarble-bulk-redeem --runtime "NODE:18-lts"

# Configure app settings
az webapp config appsettings set --resource-group rewarble-rg --name rewarble-bulk-redeem --settings \
  REWARBLE_API_BASE="https://api.rewarble.com/client/1.00" \
  REWARBLE_API_KEY="your_api_key_here" \
  REWARBLE_TEST_MODE="false"

# Deploy code
az webapp up --name rewarble-bulk-redeem --resource-group rewarble-rg
```

### Post-Deployment Checklist

- [ ] Verify environment variables are set correctly
- [ ] Test with `REWARBLE_TEST_MODE=true` first
- [ ] Check API status indicator on the homepage (should show green)
- [ ] Process a small test batch before going to production
- [ ] Set up monitoring and alerts in Azure
- [ ] Configure custom domain (optional)
- [ ] Enable HTTPS (automatic with Azure)
- [ ] Set up Azure Application Insights for logging (recommended)

## API Endpoints

The application exposes the following API endpoints:

### `GET /api/redeem`
Returns API configuration status and current mode.

**Response:**
```json
{
  "configured": true,
  "mode": "test",
  "message": "Rewarble API is configured and ready"
}
```

### `POST /api/redeem`
Redeem a single code or multiple codes.

**Single Code Request:**
```json
{
  "code": "ABC123DEF456"
}
```

**Response:**
```json
{
  "code": "ABC123DEF456",
  "success": true,
  "transactionWTRX": "txn_123456",
  "balance": 100.50,
  "currency": "EUR",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### `GET /api/balance`
Get account balance.

**Response:**
```json
{
  "balance": 1250.50,
  "currency": "EUR",
  "email": "user@example.com"
}
```

### `GET /api/products`
Get available payout products.

**Response:**
```json
[
  {
    "slug": "paypal",
    "name": "PayPal",
    "productCurrency": "USD",
    "minPayoutAmountInProductCurrency": 10,
    "maxPayoutAmountInProductCurrency": 5000
  }
]
```

### `POST /api/payout?action=calculate`
Calculate payout fees.

**Request:**
```json
{
  "productSlug": "paypal",
  "currency": "USD",
  "amount": 100
}
```

**Response:**
```json
{
  "subtotal": 100,
  "fees": 2.50,
  "total": 102.50,
  "currency": "USD"
}
```

### `POST /api/payout`
Execute a payout.

**Request:**
```json
{
  "productSlug": "paypal",
  "amount": 100,
  "currency": "USD",
  "fields": {
    "email": "recipient@example.com"
  }
}
```

**Response:**
```json
{
  "success": true,
  "trx": "TRX_123456",
  "balance": 1147.50,
  "currency": "EUR"
}
```

## Security Best Practices

1. **API Key Protection**:
   - Never commit API keys to version control
   - Use Azure App Service Application Settings for production
   - Restrict API key by IP allowlist in Rewarble dashboard

2. **Rate Limiting**:
   - The app includes built-in delays (300ms) between requests
   - Adjust delay in `src/app/page.tsx` if needed for your use case

3. **Error Handling**:
   - All API errors are caught and displayed to the user
   - Failed redemptions don't stop the batch process
   - Detailed error messages help with troubleshooting

4. **Test Mode**:
   - Always test with `REWARBLE_TEST_MODE=true` first
   - Verify results before switching to production mode

## Troubleshooting

### API Not Configured Error
- Check that `REWARBLE_API_KEY` and `REWARBLE_API_BASE` are set in environment variables
- Restart the application after changing environment variables
- Verify the API key is valid and has sufficient balance

### CSV Parsing Errors
- Ensure CSV file is properly formatted
- Check that codes are at least 8 characters
- Try with a simple single-column CSV first

### Redemption Failures
- Check error messages in the results table
- Common errors:
  - `KYC_REQUIRED`: Complete KYC verification in Rewarble account
  - `INSUFFICIENT_BALANCE`: Add funds to Rewarble account
  - `INVALID_CODE`: Code is invalid or already redeemed
  - `RATE_LIMIT_EXCEEDED`: Wait a moment and try again

### Azure Deployment Issues
- Check Application Settings are configured correctly
- View logs: `az webapp log tail --name rewarble-bulk-redeem --resource-group rewarble-rg`
- Ensure Node.js version matches (18 or higher)
- Check build completed successfully

## Project Structure

```
rewarble-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── redeem/
│   │   │   │   └── route.ts       # Code redemption endpoint
│   │   │   ├── balance/
│   │   │   │   └── route.ts       # Balance check endpoint
│   │   │   ├── payout/
│   │   │   │   └── route.ts       # Payout execution & fee calculation
│   │   │   └── products/
│   │   │       └── route.ts       # Payout products listing
│   │   ├── page.tsx               # Main page with tab navigation
│   │   └── layout.tsx             # Root layout
│   ├── components/
│   │   ├── RedeemTab.tsx          # Bulk code redemption UI
│   │   ├── BalanceTab.tsx         # Balance display UI
│   │   └── PayoutTab.tsx          # Payout form UI
│   └── lib/
│       ├── rewarble.ts            # Rewarble API client library
│       └── csv.ts                 # CSV parsing & export utilities
├── public/                        # Static assets
├── .env.local                     # Local environment variables (not committed)
├── .env.example                   # Example environment variables
├── web.config                     # Azure IIS configuration
├── .deployment                    # Azure deployment config
└── package.json                   # Dependencies and scripts
```

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **API Client**: Undici
- **Validation**: Zod
- **CSV Parsing**: PapaParse
- **Hosting**: Azure App Service

## Rate Limits & Performance

- The app processes codes sequentially with a 300ms delay between requests
- Adjust the delay in `src/components/RedeemTab.tsx` if needed:
  ```typescript
  await new Promise((resolve) => setTimeout(resolve, 300)); // Change 300 to your desired delay in ms
  ```
- For large batches (1000+ codes), consider:
  - Processing in smaller batches
  - Increasing the delay to avoid rate limits
  - Monitoring Rewarble API rate limit headers

## Support & Documentation

- **Rewarble API Docs**: https://docs.rewarble.com/client/overview
- **Rewarble Support**: https://rewarble.com/support
- **Azure App Service Docs**: https://docs.microsoft.com/en-us/azure/app-service/
- **Next.js Docs**: https://nextjs.org/docs

## License

This project is provided as-is for use with the Rewarble API.

## Contributing

Feel free to submit issues or pull requests to improve the application.

---

**Note**: This application is designed for business/partner use with proper Rewarble API credentials. Ensure you have the necessary permissions and API access before deployment.
