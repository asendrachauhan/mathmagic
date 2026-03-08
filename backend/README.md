## MathMagic Backend

A Node.js + Express.js backend for the **MathMagic** children's math learning app.

### Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Auth**: JWT (7 day expiry), bcryptjs
- **Security**: Helmet, CORS, express-rate-limit
- **AI**: OpenAI (math story problem generation)
- **Payments**: Razorpay

### Getting Started

1. **Install dependencies**

```bash
cd backend
npm install
```

2. **Configure environment**

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

3. **Run in development**

```bash
npm run dev
```

4. **Run in production**

```bash
npm start
```

### API Response Format

All endpoints respond in the following format:

```json
{
  "success": true,
  "data": {},
  "message": "Human readable message"
}
```

