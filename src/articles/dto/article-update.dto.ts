export interface UpdateArticleDTO {
  title?: string | null;
  description?: string | null;
  body?: string | null;
}

export interface UpdateArticleRequest {
  article: UpdateArticleDTO;
}
