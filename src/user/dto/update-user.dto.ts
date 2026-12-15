export interface UpdateUserDTO {
  username?: string | null;
  email?: string | null;
  bio?: string | null;
  image?: string | null;
}

export interface UpdateUserRequest {
  user: UpdateUserDTO;
}
