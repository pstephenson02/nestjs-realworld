import { hash } from 'argon2';
import { badRequest } from '../http/errors';
import type { NewUserDTO } from './dto/register.dto';
import type { PrismaService } from '../prisma/prisma.service';

export class UsersService {
  constructor(private prisma: PrismaService) {}

  public async register(dto: NewUserDTO) {
    if ((await this.prisma.user.count({ where: { email: dto.email } })) > 0) {
      throw badRequest('This email is already used');
    }

    return await this.prisma.user.create({
      data: {
        name: dto.username,
        email: dto.email,
        password: await hash(dto.password),
      },
    });
  }
}
