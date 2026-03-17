import mongoose from 'mongoose';
import User from '../models/User.js';

const userSchema = {
  type: 'object',
  required: ['name', 'email'], // Обов'язкові поля
  properties: {
    name: { 
      type: 'string', 
      minLength: 3,
      errorMessage: { minLength: 'Ім’я має бути не коротшим за 3 символи' }
    },
    email: { 
      type: 'string', 
      format: 'email' // Перевірка на формат пошти
    },
    age: { 
      type: 'integer', 
      minimum: 1, 
      maximum: 120 
    }
  }
};

const deleteUserSchema = {
  params: {
    type: 'object',
    properties: {
      id: { 
        type: 'string', 
        pattern: '^[0-9a-fA-F]{24}$',
        errorMessage: { pattern: 'Некоректний формат ID користувача' }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' }
      }
    }
  }
};

// Схема для параметрів (валідація ID в URL)
const paramsSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' } // Перевірка формату MongoDB ObjectId
  }
};

export default async function (fastify, opts) {
    
    // Отримання всіх (без змін)
    fastify.get('/users', async (request, reply) => {
        return await User.find();
    });

    // Створення з валідацією body
    fastify.post('/users', {
        schema: {
            body: userSchema,
            response: {
                201: userSchema // Ми також можемо валідувати ТЕ, що відправляємо клієнту
            }
        }
    }, async (request, reply) => {
        const newUser = new User(request.body);
        await newUser.save();
        reply.code(201).send(newUser);
    });

    // Оновлення з валідацією ID та body
    fastify.put('/users/:id', {
        schema: {
            params: paramsSchema,
            body: userSchema
        }
    }, async (request, reply) => {
        const updatedUser = await User.findByIdAndUpdate(request.params.id, request.body, { new: true });
        if (!updatedUser) return reply.code(404).send({ error: 'User not found' });
        return updatedUser;
    });

    fastify.delete('/users/:id', { schema: deleteUserSchema }, async (request, reply) => {
    try {
        const { id } = request.params;
        
        const deletedUser = await User.findByIdAndDelete(id);

        if (!deletedUser) {
            return reply.code(404).send({ 
                error: 'Not Found', 
                message: 'Користувача з таким ID не знайдено' 
            });
        }

        return { message: `Користувача ${deletedUser.name} успішно видалено` };
    } catch (err) {
        fastify.log.error(err);
        return reply.code(500).send({ error: 'Помилка сервера при видаленні' });
    }
});

fastify.setErrorHandler((error, request, reply) => {
    // Якщо це помилка валідації (Ajv)
    if (error.validation) {
        return reply.status(400).send({
            status: 'error',
            message: 'Дані не пройшли перевірку',
            errors: error.validation // Тут будуть деталі для підсвічування полів
        });
    }

    // Для всіх інших справжніх помилок 500
    fastify.log.error(error);
    reply.status(500).send({ error: 'Внутрішня помилка сервера' });
});
}