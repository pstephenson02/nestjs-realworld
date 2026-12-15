import type { PagedQuery } from '../../pagination';

export interface ArticlesListQuery extends PagedQuery {
  author?: string;
  favorited?: string;
  tag?: string;
}
