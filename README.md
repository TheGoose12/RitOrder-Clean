# RitOrder - Shopify Order Management App

A powerful Node.js/Express application for managing Shopify orders with automated browser automation using Puppeteer.

## Features

- Automated Shopify order management
- Browser automation with Puppeteer
- RESTful API endpoints
- CORS-enabled for cross-origin requests
- Environment-based configuration

## Tech Stack

- **Backend**: Node.js, Express 5.1.0
- **Automation**: Puppeteer 24.22.3
- **HTTP Client**: Axios
- **Environment**: dotenv for configuration
- **Development**: Nodemon for hot-reloading

## Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/RitOrder.git
cd RitOrder/ritorder-app/server
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the server directory with your configuration.

4. Run the application:
```bash
# Development mode with hot-reloading
npm run dev

# Production mode
npm start
```

## Deployment

This app is configured for easy deployment on Vercel:

1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy with one click

## Project Structure

```
RitOrder/
├── ritorder-app/
│   └── server/
│       ├── index.js          # Main server file
│       ├── app.html          # Frontend HTML
│       ├── package.json      # Dependencies
│       ├── vercel.json       # Vercel configuration
│       └── test-*.js         # Test files
├── CLAUDE.md                 # Claude Code instructions
└── PROJECT-CONTEXT.md        # Project documentation
```

## API Endpoints

The server provides various endpoints for order management. See `index.js` for full API documentation.

## Environment Variables

Required environment variables should be set in `.env` file:
- See `.env` file for configuration options

## Testing

Various test files are included for different features:
- Order management tests
- OAuth flow tests
- Dashboard tests
- Reordering functionality tests

## License

ISC

## Author

Your Name

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.