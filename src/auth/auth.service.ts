import { verify } from 'argon2';
import { JsonWebTokenError, sign, verify as verifyJwt } from 'jsonwebtoken';
import type { JwtPayload } from 'jsonwebtoken';
import { UserDTO } from '../user/dto/current-user.dto';
import type { User } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';

export class AuthService {
  private readonly secret: string;

  constructor(
    private prisma: PrismaService,
    secret = process.env.JWT_SECRET,
  ) {
    if (!secret) throw new Error('JWT_SECRET is required');
    this.secret = secret;
  }

  public async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findFirst({ where: { email } });

    if (!user?.password) {
      return null;
    }

    if (!(await verify(user.password, password))) {
      return null;
    }

    return user;
  }

  public getUserWithToken(user: User) {
    return UserDTO.map(
      user,
      sign(
        {
          username: user.name,
          sub: user.id,
        },
        this.secret,
        { expiresIn: '7d' },
      ),
    );
  }

  async userFromAuthorization(header: string | undefined) {
    const match = header?.match(/^Token\s+(\S+)$/i);
    if (!match) return null;

    let claims: JwtPayload | string;
    try {
      claims = verifyJwt(match[1], this.secret);
    } catch (error) {
      if (error instanceof JsonWebTokenError) return null;
      throw error;
    }
    if (
      typeof claims === 'string' ||
      typeof claims.sub !== 'number' ||
      !Number.isInteger(claims.sub)
    ) {
      return null;
    }
    return this.prisma.user.findUnique({ where: { id: claims.sub } });
  }
}
