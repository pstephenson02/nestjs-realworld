import { badRequest } from '../http/errors';
import type { User } from '../generated/prisma/client';
import type { UpdateUserDTO } from './dto/update-user.dto';
import type { PrismaService } from '../prisma/prisma.service';

export class UserService {
  constructor(private prisma: PrismaService) {}

  public async update(dto: UpdateUserDTO, user: User) {
    if (
      dto.email &&
      (await this.prisma.user.count({
        where: {
          email: dto.email,
          id: {
            not: user.id,
          },
        },
      })) > 0
    ) {
      throw badRequest('This email is already used');
    }

    return await this.prisma.user.update({
      where: { id: user.id },
      data: {
        name: dto.username ?? user.name,
        email: dto.email ?? user.email,
        bio: dto.bio ?? user.bio,
        image: dto.image ?? user.image,
      },
    });
  }
}
