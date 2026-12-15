import type { User } from '../../generated/prisma/client';

export class UserDTO {
  email: string;
  username: string;
  bio: string;
  image: string;
  token: string;

  static map(user: User, token: string) {
    const dto = new UserDTO();
    dto.username = user.name;
    dto.email = user.email;
    dto.bio = user.bio || '';
    dto.image = user.image || '';
    dto.token = token;
    return dto;
  }
}

export class UserResponse {
  user: UserDTO;
}
