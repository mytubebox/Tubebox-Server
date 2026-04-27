import { AuthRepository } from '../modules/auth/auth.repository.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { AuthController } from '../modules/auth/auth.controller.js';
import { UserRepository } from '../modules/user/user.repository.js';
import { UserService } from '../modules/user/user.service.js';
import { UserController } from '../modules/user/user.controller.js';

class ServiceFactory {
  private authRepository?: AuthRepository;
  private authService?: AuthService;
  private authController?: AuthController;

  private userRepository?: UserRepository;
  private userService?: UserService;
  private userController?: UserController;

  getAuthRepository() {
    if (!this.authRepository) {
      this.authRepository = new AuthRepository();
    }
    return this.authRepository;
  }

  getAuthService() {
    if (!this.authService) {
      this.authService = new AuthService(this.getAuthRepository());
    }
    return this.authService;
  }

  getAuthController() {
    if (!this.authController) {
      this.authController = new AuthController(this.getAuthService());
    }
    return this.authController;
  }

  getUserRepository() {
    if (!this.userRepository) {
      this.userRepository = new UserRepository();
    }
    return this.userRepository;
  }

  getUserService() {
    if (!this.userService) {
      this.userService = new UserService(this.getUserRepository());
    }
    return this.userService;
  }

  getUserController() {
    if (!this.userController) {
      this.userController = new UserController(this.getUserService());
    }
    return this.userController;
  }
}

export const serviceFactory = new ServiceFactory();
