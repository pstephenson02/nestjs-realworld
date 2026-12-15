export interface NewUserDTO {
  email: string;
  username: string;
  password: string;
}

export interface NewUserRequest {
  user: NewUserDTO;
}
