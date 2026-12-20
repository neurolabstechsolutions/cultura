import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserFromJwt } from '../interfaces/jwt-payload.interface';

export const CurrentUser = createParamDecorator(
  (data: keyof UserFromJwt | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: UserFromJwt = request.user;
    return data ? user?.[data] : user;
  },
);
