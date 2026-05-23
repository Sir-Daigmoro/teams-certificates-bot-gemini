# Imagen base ligera de Node
FROM node:20-alpine

# Carpeta de trabajo dentro del contenedor
WORKDIR /usr/src/app

# Copiar package.json y package-lock (si existe)
COPY package*.json ./

# Instalar dependencias (sin dev, para producción)
RUN npm install --omit=dev

# Copiar el resto del código
COPY . .

# Cloud Run define la variable de entorno PORT
# Nuestro server.js ya lee process.env.PORT (via config)
CMD ["npm", "start"]
