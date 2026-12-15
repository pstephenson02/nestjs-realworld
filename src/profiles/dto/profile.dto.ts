import type { FollowerUser, User } from '../../generated/prisma/client';

export class ProfileDTO {
  username: string;
  bio: string | null;
  image: string | null;
  following: boolean;

  static map(
    user: User & {
      following: FollowerUser[];
    },
    currentUser: User | null,
  ) {
    const dto = new ProfileDTO();
    dto.username = user.name;
    dto.bio = user.bio;
    dto.image = user.image;
    dto.following =
      currentUser != null &&
      user.following.some((follower) => follower.followerId === currentUser.id);
    return dto;
  }
}

export class ProfileResponse {
  profile: ProfileDTO;
}
