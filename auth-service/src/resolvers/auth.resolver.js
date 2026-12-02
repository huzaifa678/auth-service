import { loginBreaker, refreshTokenBreaker, registerUser } from '#service/auth.service.js';
import { UserDAO } from '#dao/auth.dao.js';
import {
  validateRegister,
  validateCredentials,
  validateToken,
} from '#validation/auth.validation.js';

export const resolvers = {
  Query: {
    me: async (_, __, { userId }) => {
      if (!userId) return null;
      return UserDAO.findById(userId);
    },
  },

  Mutation: {
    register: async (_, { email, password }) => {
      const input = validateRegister({ email, password });
      return registerUser(input);
    },

    login: async (_, { email, password }) => {
      const input = validateCredentials({ email, password });
      const result = await loginBreaker.fire(input);
      if (result.error) throw new Error(result.error);
      return result;
    },

    refreshToken: async (_, { token }) => {
      const result = await refreshTokenBreaker.fire({ token: validateToken(token) });
      if (result.error) throw new Error(result.error);
      return result;
    },

    logout: async (_, { token }) => {
      await UserDAO.deleteManyByToken(validateToken(token));
      return true;
    },
  },

  User: {
    refreshTokens: (parent) => UserDAO.getRefreshTokens(parent.id),
  },
};
