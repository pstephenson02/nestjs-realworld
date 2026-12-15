import { ProfileDTO } from '../../profiles/dto/profile.dto';
import type {
  Article,
  ArticleFavorite,
  ArticleTag,
  FollowerUser,
  Tag,
  User,
} from '../../generated/prisma/client';

export class ArticleDTO {
  title: string;
  slug: string;
  description: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
  tagList: string[] = [];
  author: ProfileDTO;
  favorited: boolean;
  favoritesCount: number;

  static map(
    article: Article & {
      favoredUsers: (ArticleFavorite & {
        user: User;
      })[];
      tags: (ArticleTag & {
        tag: Tag;
      })[];
      author: User & {
        following: FollowerUser[];
      };
    },
    currentUser: User | null,
  ) {
    const dto = new ArticleDTO();
    dto.title = article.title;
    dto.slug = article.slug;
    dto.description = article.description;
    dto.body = article.body;
    dto.author = ProfileDTO.map(article.author, currentUser);
    dto.tagList = article.tags.map((t) => t.tag.name).sort();
    dto.favorited = article.favoredUsers.some(
      (u) => u.userId === currentUser?.id,
    );
    dto.favoritesCount = article.favoredUsers.length;
    dto.createdAt = article.createdAt;
    dto.updatedAt = article.updatedAt;
    return dto;
  }
}

export class SingleArticleResponse {
  article: ArticleDTO;
}

export class MultipleArticlesResponse {
  articles: ArticleDTO[];
  articlesCount: number;
}
