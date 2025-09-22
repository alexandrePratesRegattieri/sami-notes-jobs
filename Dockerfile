FROM node:20.12.1-alpine

ARG NPM_TOKEN=$NPM_TOKEN

LABEL maintainer="Alexandre Prates Regattieri <alexandre.prates@samisaude.com>"

# Set the working directory
WORKDIR /usr/src/app

# Create a new group 'nodegroup' and add 'node' user to this group
RUN addgroup nodegroup && addgroup node nodegroup

# Set the ownership and permissions of the working directory
RUN chown node:nodegroup /usr/src/app && chmod 775 /usr/src/app

# Copy source code
COPY --chown=node:nodegroup package*.json ./ .npmrc ./


# Running npm install
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# Copy the rest of your app's source code from your host to your image filesystem.
COPY --chown=node:nodegroup . .

# Switch to 'node' user
USER node
