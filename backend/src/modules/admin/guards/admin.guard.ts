import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Usuário não autenticado');
    }

    if (user.role !== 'admin' && user.role !== 'reviewer') {
      throw new ForbiddenException('Acesso negado. Apenas administradores e revisores podem acessar esta funcionalidade');
    }

    return true;
  }
}

