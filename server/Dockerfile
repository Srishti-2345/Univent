
# Use Node.js 22 on Alpine Linux as the base image
FROM node:22-bookworm-slim

# Set the working directory inside the container
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install dependencies using the lock file
RUN npm ci

# Copy the remaining backend source code
COPY . .

# Document the port used by the Express application
EXPOSE 3000

# Start the backend
CMD ["npm", "start"]
