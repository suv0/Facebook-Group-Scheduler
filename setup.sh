#!/bin/bash

echo "🚀 Facebook Group Scheduler - Quick Setup"
echo "=========================================="

echo "Step 1: Installing root dependencies..."
npm install

echo "Step 2: Installing server dependencies..."
cd server
npm install
cd ..

echo "Step 3: Installing client dependencies..."
cd client
npm install
cd ..

echo "Step 4: Setting up environment files..."
if [ ! -f "server/.env" ]; then
    cp "server/.env.example" "server/.env"
    echo "✅ Created server/.env from template"
else
    echo "⚠️  server/.env already exists"
fi

if [ ! -f "client/.env" ]; then
    cp "client/.env.example" "client/.env"
    echo "✅ Created client/.env from template"
else
    echo "⚠️  client/.env already exists"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit server/.env and client/.env with your Facebook App credentials"
echo "2. Run 'npm run dev' to start both servers"
echo "3. Open http://localhost:3000 in your browser"
echo ""
echo "For detailed setup instructions, see GETTING_STARTED.md"
