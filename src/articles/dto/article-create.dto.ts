export interface NewArticleDTO {
  title: string;
  description: string;
  body: string;
  tagList?: string[];
}

export interface NewArticleRequest {
  article: NewArticleDTO;
}
