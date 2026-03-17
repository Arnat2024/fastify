import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import mongoose from 'mongoose';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import ajvErrors from 'ajv-errors';
import ajvFormats from 'ajv-formats';

const fastify = Fastify({ 
    logger: true,
    ajv: {
        customOptions: {
            allErrors: true, // Обов'язково для ajv-errors
            strict: false,   // Дозволяє використовувати невідомі ключові слова
        },
        plugins: [
            ajvErrors,
            ajvFormats
        ]
    }
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const logFilePath = join(__dirname, 'errors.log');



// Налаштування CORS
await fastify.register(cors, {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
});

// Глобальний обробник помилок (замість логера Restify)
fastify.setErrorHandler((error, request, reply) => {
    const logMessage = `[${new Date().toISOString()}] ${error.name}: ${error.message}\n`;
    fs.appendFile(logFilePath, logMessage, (err) => {
        if (err) console.error('Failed to write to log file:', err);
    });

    fastify.log.error(error);
    reply.status(500).send({ error: error.message });
});

// Підключення MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB підключено'))
    .catch(err => {
        console.error('❌ Помилка БД:', err.message);
        process.exit(1);
    });

// Реєстрація маршрутів
import userRoutes from './routes/users.js';
fastify.register(userRoutes);

// Запуск сервера
const start = async () => {
    try {
        const PORT = process.env.PORT || 5000;
        await fastify.listen({ port: PORT, host: '0.0.0.0' });
        console.log(`Fastify працює на http://localhost:${PORT}`);
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

start();