import type { Link } from '../../../../../types';
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** The possible states of a check run in a status rollup. */
export type CheckRunState =
  /** The check run requires action. */
  | 'ACTION_REQUIRED'
  /** The check run has been cancelled. */
  | 'CANCELLED'
  /** The check run has been completed. */
  | 'COMPLETED'
  /** The check run has failed. */
  | 'FAILURE'
  /** The check run is in progress. */
  | 'IN_PROGRESS'
  /** The check run was neutral. */
  | 'NEUTRAL'
  /** The check run is in pending state. */
  | 'PENDING'
  /** The check run has been queued. */
  | 'QUEUED'
  /** The check run was skipped. */
  | 'SKIPPED'
  /** The check run was marked stale by GitHub. Only GitHub can use this conclusion. */
  | 'STALE'
  /** The check run has failed at startup. */
  | 'STARTUP_FAILURE'
  /** The check run has succeeded. */
  | 'SUCCESS'
  /** The check run has timed out. */
  | 'TIMED_OUT'
  /** The check run is in waiting state. */
  | 'WAITING';

/** The possible state reasons of a discussion. */
export type DiscussionStateReason =
  /** The discussion is a duplicate of another */
  | 'DUPLICATE'
  /** The discussion is no longer relevant */
  | 'OUTDATED'
  /** The discussion was reopened */
  | 'REOPENED'
  /** The discussion has been resolved */
  | 'RESOLVED';

/** The display color of a single-select field option. */
export type IssueFieldSingleSelectOptionColor =
  /** blue */
  | 'BLUE'
  /** gray */
  | 'GRAY'
  /** green */
  | 'GREEN'
  /** orange */
  | 'ORANGE'
  /** pink */
  | 'PINK'
  /** purple */
  | 'PURPLE'
  /** red */
  | 'RED'
  /** yellow */
  | 'YELLOW';

/** The possible states of an issue. */
export type IssueState =
  /** An issue that has been closed */
  | 'CLOSED'
  /** An issue that is still open */
  | 'OPEN';

/** The possible state reasons of an issue. */
export type IssueStateReason =
  /** An issue that has been closed as completed */
  | 'COMPLETED'
  /** An issue that has been closed as a duplicate. */
  | 'DUPLICATE'
  /** An issue that has been closed as not planned */
  | 'NOT_PLANNED'
  /** An issue that has been reopened */
  | 'REOPENED';

/** The possible color for an issue type */
export type IssueTypeColor =
  /** blue */
  | 'BLUE'
  /** gray */
  | 'GRAY'
  /** green */
  | 'GREEN'
  /** orange */
  | 'ORANGE'
  /** pink */
  | 'PINK'
  /** purple */
  | 'PURPLE'
  /** red */
  | 'RED'
  /** yellow */
  | 'YELLOW';

/** The possible states of a milestone. */
export type MilestoneState =
  /** A milestone that has been closed. */
  | 'CLOSED'
  /** A milestone that is still open. */
  | 'OPEN';

/** The review status of a pull request. */
export type PullRequestReviewDecision =
  /** The pull request has received an approving review. */
  | 'APPROVED'
  /** Changes have been requested on the pull request. */
  | 'CHANGES_REQUESTED'
  /** A review is required before the pull request can be merged. */
  | 'REVIEW_REQUIRED';

/** The possible states of a pull request review. */
export type PullRequestReviewState =
  /** A review allowing the pull request to merge. */
  | 'APPROVED'
  /** A review blocking the pull request from merging. */
  | 'CHANGES_REQUESTED'
  /** An informational review. */
  | 'COMMENTED'
  /** A review that has been dismissed. */
  | 'DISMISSED'
  /** A review that has not yet been submitted. */
  | 'PENDING';

/** The possible states of a pull request. */
export type PullRequestState =
  /** A pull request that has been closed without being merged. */
  | 'CLOSED'
  /** A pull request that has been closed by being merged. */
  | 'MERGED'
  /** A pull request that is still open. */
  | 'OPEN';

/** Emojis that can be attached to Issues, Pull Requests and Comments. */
export type ReactionContent =
  /** Represents the `:confused:` emoji. */
  | 'CONFUSED'
  /** Represents the `:eyes:` emoji. */
  | 'EYES'
  /** Represents the `:heart:` emoji. */
  | 'HEART'
  /** Represents the `:hooray:` emoji. */
  | 'HOORAY'
  /** Represents the `:laugh:` emoji. */
  | 'LAUGH'
  /** Represents the `:rocket:` emoji. */
  | 'ROCKET'
  /** Represents the `:-1:` emoji. */
  | 'THUMBS_DOWN'
  /** Represents the `:+1:` emoji. */
  | 'THUMBS_UP';

/** The possible commit status states. */
export type StatusState =
  /** Status is errored. */
  | 'ERROR'
  /** Status is expected. */
  | 'EXPECTED'
  /** Status is failing. */
  | 'FAILURE'
  /** Status is pending. */
  | 'PENDING'
  /** Status is successful. */
  | 'SUCCESS';

type AuthorFields_Bot_Fragment = { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' };

type AuthorFields_EnterpriseUserAccount_Fragment = { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' };

type AuthorFields_Mannequin_Fragment = { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' };

type AuthorFields_Organization_Fragment = { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' };

type AuthorFields_User_Fragment = { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' };

export type AuthorFieldsFragment =
  | AuthorFields_Bot_Fragment
  | AuthorFields_EnterpriseUserAccount_Fragment
  | AuthorFields_Mannequin_Fragment
  | AuthorFields_Organization_Fragment
  | AuthorFields_User_Fragment
;

export type MilestoneFieldsFragment = { state: MilestoneState, title: string };

export type ReactionGroupFieldsFragment = { content: ReactionContent, reactors: { totalCount: number } };

export type LabelFieldsFragment = { name: string, color: string };

export type FetchDiscussionByNumberQueryVariables = Exact<{
  owner: string;
  name: string;
  number: number;
  lastThreadedComments?: number | null | undefined;
  lastReplies?: number | null | undefined;
  firstLabels?: number | null | undefined;
}>;


export type FetchDiscussionByNumberQuery = { repository: { discussion: { __typename: 'Discussion', number: number, title: string, stateReason: DiscussionStateReason | null, isAnswered: boolean | null, url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, replies: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, author:
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
                | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
                | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
               | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null } | null };

export type DiscussionDetailsFragment = { __typename: 'Discussion', number: number, title: string, stateReason: DiscussionStateReason | null, isAnswered: boolean | null, url: Link, author:
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
   | null, comments: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, replies: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null };

export type CommentFieldsFragment = { createdAt: string, url: Link, author:
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
   | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null };

export type DiscussionCommentFieldsFragment = { createdAt: string, url: Link, replies: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, author:
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
   | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null };

export type FetchIssueByNumberQueryVariables = Exact<{
  owner: string;
  name: string;
  number: number;
  lastComments?: number | null | undefined;
  firstLabels?: number | null | undefined;
  firstIssueFieldValues?: number | null | undefined;
}>;


export type FetchIssueByNumberQuery = { repository: { issue: { __typename: 'Issue', number: number, title: string, url: Link, state: IssueState, stateReason: IssueStateReason | null, milestone: { state: MilestoneState, title: string } | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, issueType: { name: string, color: IssueTypeColor } | null, parent: { number: number, title: string, url: Link } | null, subIssuesSummary: { total: number, completed: number, percentCompleted: number }, issueFieldValues: { nodes: Array<
          | { __typename: 'IssueFieldDateValue', dateValue: string, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldMultiSelectValue', options: Array<{ name: string, color: IssueFieldSingleSelectOptionColor }>, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldNumberValue', numberValue: number, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldSingleSelectValue', name: string, color: IssueFieldSingleSelectOptionColor, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldTextValue', textValue: string, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
         | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null } | null };

export type IssueDetailsFragment = { __typename: 'Issue', number: number, title: string, url: Link, state: IssueState, stateReason: IssueStateReason | null, milestone: { state: MilestoneState, title: string } | null, author:
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
   | null, comments: { totalCount: number, nodes: Array<{ url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, issueType: { name: string, color: IssueTypeColor } | null, parent: { number: number, title: string, url: Link } | null, subIssuesSummary: { total: number, completed: number, percentCompleted: number }, issueFieldValues: { nodes: Array<
      | { __typename: 'IssueFieldDateValue', dateValue: string, field:
          | { name: string }
          | Record<PropertyKey, never>
         | null }
      | { __typename: 'IssueFieldMultiSelectValue', options: Array<{ name: string, color: IssueFieldSingleSelectOptionColor }>, field:
          | { name: string }
          | Record<PropertyKey, never>
         | null }
      | { __typename: 'IssueFieldNumberValue', numberValue: number, field:
          | { name: string }
          | Record<PropertyKey, never>
         | null }
      | { __typename: 'IssueFieldSingleSelectValue', name: string, color: IssueFieldSingleSelectOptionColor, field:
          | { name: string }
          | Record<PropertyKey, never>
         | null }
      | { __typename: 'IssueFieldTextValue', textValue: string, field:
          | { name: string }
          | Record<PropertyKey, never>
         | null }
     | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null };

export type SearchIssuesQueryVariables = Exact<{
  query: string;
  first: number;
}>;


export type SearchIssuesQuery = { search: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue', id: string, number: number, title: string, url: Link, state: IssueState, updatedAt: string, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest' }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null } };

export type IssueSearchResultFragment = { issueCount: number, nodes: Array<
    | { __typename: 'App' }
    | { __typename: 'Discussion' }
    | { __typename: 'Issue', id: string, number: number, title: string, url: Link, state: IssueState, updatedAt: string, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
          | { __typename: 'Organization', login: string, avatarUrl: Link }
          | { __typename: 'User', login: string, avatarUrl: Link }
         }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
    | { __typename: 'MarketplaceListing' }
    | { __typename: 'Organization' }
    | { __typename: 'PullRequest' }
    | { __typename: 'Repository' }
    | { __typename: 'User' }
   | null> | null };

export type SearchIssueViewsQueryVariables = Exact<{
  assigned: string;
  created: string;
  mentioned: string;
  involves: string;
  first: number;
}>;


export type SearchIssueViewsQuery = { assigned: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue', id: string, number: number, title: string, url: Link, state: IssueState, updatedAt: string, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest' }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, created: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue', id: string, number: number, title: string, url: Link, state: IssueState, updatedAt: string, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest' }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, mentioned: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue', id: string, number: number, title: string, url: Link, state: IssueState, updatedAt: string, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest' }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, involves: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue', id: string, number: number, title: string, url: Link, state: IssueState, updatedAt: string, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest' }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null } };

export type FetchMergedDetailsTemplateQueryVariables = Exact<{
  ownerINDEX: string;
  nameINDEX: string;
  numberINDEX: number;
  isDiscussionNotificationINDEX: boolean;
  isIssueNotificationINDEX: boolean;
  isPullRequestNotificationINDEX: boolean;
  lastComments?: number | null | undefined;
  lastThreadedComments?: number | null | undefined;
  lastReplies?: number | null | undefined;
  lastReviews?: number | null | undefined;
  firstReviewThreads?: number | null | undefined;
  firstLabels?: number | null | undefined;
  firstClosingIssues?: number | null | undefined;
  firstIssueFieldValues?: number | null | undefined;
}>;


export type FetchMergedDetailsTemplateQuery = { repository: { discussion?: { __typename: 'Discussion', number: number, title: string, stateReason: DiscussionStateReason | null, isAnswered: boolean | null, url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, replies: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, author:
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
                | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
                | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
               | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null, issue?: { __typename: 'Issue', number: number, title: string, url: Link, state: IssueState, stateReason: IssueStateReason | null, milestone: { state: MilestoneState, title: string } | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, issueType: { name: string, color: IssueTypeColor } | null, parent: { number: number, title: string, url: Link } | null, subIssuesSummary: { total: number, completed: number, percentCompleted: number }, issueFieldValues: { nodes: Array<
          | { __typename: 'IssueFieldDateValue', dateValue: string, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldMultiSelectValue', options: Array<{ name: string, color: IssueFieldSingleSelectOptionColor }>, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldNumberValue', numberValue: number, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldSingleSelectValue', name: string, color: IssueFieldSingleSelectOptionColor, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldTextValue', textValue: string, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
         | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null, pullRequest?: { __typename: 'PullRequest', number: number, title: string, url: Link, state: PullRequestState, merged: boolean, isDraft: boolean, isInMergeQueue: boolean, reviewDecision: PullRequestReviewDecision | null, milestone: { state: MilestoneState, title: string } | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ updatedAt: string, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, reviewRequests: { nodes: Array<{ requestedReviewer:
            | { __typename: 'Bot' }
            | { __typename: 'EnterpriseTeam' }
            | { __typename: 'Mannequin' }
            | { __typename: 'Team' }
            | { __typename: 'User', login: string }
           | null } | null> | null } | null, reviews: { totalCount: number, nodes: Array<{ state: PullRequestReviewState, submittedAt: string | null, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null } | null> | null } | null, reviewThreads: { nodes: Array<{ isResolved: boolean, comments: { nodes: Array<{ author:
                | { login: string }
                | { login: string }
                | { login: string }
                | { login: string }
                | { login: string }
               | null } | null> | null } } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, closingIssuesReferences: { nodes: Array<{ number: number, url: Link } | null> | null } | null, stackEntry: { position: number, stack: { size: number } | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null, statusCheckRollup: { state: StatusState, contexts: { checkRunCountsByState: Array<{ state: CheckRunState, count: number }> | null, statusContextCountsByState: Array<{ state: StatusState, count: number }> | null } } | null } | null } | null };

export type MergedDetailsQueryTemplateFragment = { repository: { discussion?: { __typename: 'Discussion', number: number, title: string, stateReason: DiscussionStateReason | null, isAnswered: boolean | null, url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, replies: { totalCount: number, nodes: Array<{ createdAt: string, url: Link, author:
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
                | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
                | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
                | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
               | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null, issue?: { __typename: 'Issue', number: number, title: string, url: Link, state: IssueState, stateReason: IssueStateReason | null, milestone: { state: MilestoneState, title: string } | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, issueType: { name: string, color: IssueTypeColor } | null, parent: { number: number, title: string, url: Link } | null, subIssuesSummary: { total: number, completed: number, percentCompleted: number }, issueFieldValues: { nodes: Array<
          | { __typename: 'IssueFieldDateValue', dateValue: string, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldMultiSelectValue', options: Array<{ name: string, color: IssueFieldSingleSelectOptionColor }>, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldNumberValue', numberValue: number, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldSingleSelectValue', name: string, color: IssueFieldSingleSelectOptionColor, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
          | { __typename: 'IssueFieldTextValue', textValue: string, field:
              | { name: string }
              | Record<PropertyKey, never>
             | null }
         | null> | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null, pullRequest?: { __typename: 'PullRequest', number: number, title: string, url: Link, state: PullRequestState, merged: boolean, isDraft: boolean, isInMergeQueue: boolean, reviewDecision: PullRequestReviewDecision | null, milestone: { state: MilestoneState, title: string } | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ updatedAt: string, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, reviewRequests: { nodes: Array<{ requestedReviewer:
            | { __typename: 'Bot' }
            | { __typename: 'EnterpriseTeam' }
            | { __typename: 'Mannequin' }
            | { __typename: 'Team' }
            | { __typename: 'User', login: string }
           | null } | null> | null } | null, reviews: { totalCount: number, nodes: Array<{ state: PullRequestReviewState, submittedAt: string | null, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null } | null> | null } | null, reviewThreads: { nodes: Array<{ isResolved: boolean, comments: { nodes: Array<{ author:
                | { login: string }
                | { login: string }
                | { login: string }
                | { login: string }
                | { login: string }
               | null } | null> | null } } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, closingIssuesReferences: { nodes: Array<{ number: number, url: Link } | null> | null } | null, stackEntry: { position: number, stack: { size: number } | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null, statusCheckRollup: { state: StatusState, contexts: { checkRunCountsByState: Array<{ state: CheckRunState, count: number }> | null, statusContextCountsByState: Array<{ state: StatusState, count: number }> | null } } | null } | null } | null };

export type FetchPullRequestByNumberQueryVariables = Exact<{
  owner: string;
  name: string;
  number: number;
  firstLabels?: number | null | undefined;
  lastComments?: number | null | undefined;
  lastReviews?: number | null | undefined;
  firstReviewThreads?: number | null | undefined;
  firstClosingIssues?: number | null | undefined;
}>;


export type FetchPullRequestByNumberQuery = { repository: { pullRequest: { __typename: 'PullRequest', number: number, title: string, url: Link, state: PullRequestState, merged: boolean, isDraft: boolean, isInMergeQueue: boolean, reviewDecision: PullRequestReviewDecision | null, milestone: { state: MilestoneState, title: string } | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, comments: { totalCount: number, nodes: Array<{ updatedAt: string, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, reviewRequests: { nodes: Array<{ requestedReviewer:
            | { __typename: 'Bot' }
            | { __typename: 'EnterpriseTeam' }
            | { __typename: 'Mannequin' }
            | { __typename: 'Team' }
            | { __typename: 'User', login: string }
           | null } | null> | null } | null, reviews: { totalCount: number, nodes: Array<{ state: PullRequestReviewState, submittedAt: string | null, url: Link, author:
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
            | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
            | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
           | null } | null> | null } | null, reviewThreads: { nodes: Array<{ isResolved: boolean, comments: { nodes: Array<{ author:
                | { login: string }
                | { login: string }
                | { login: string }
                | { login: string }
                | { login: string }
               | null } | null> | null } } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, closingIssuesReferences: { nodes: Array<{ number: number, url: Link } | null> | null } | null, stackEntry: { position: number, stack: { size: number } | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null, statusCheckRollup: { state: StatusState, contexts: { checkRunCountsByState: Array<{ state: CheckRunState, count: number }> | null, statusContextCountsByState: Array<{ state: StatusState, count: number }> | null } } | null } | null } | null };

export type PullRequestDetailsFragment = { __typename: 'PullRequest', number: number, title: string, url: Link, state: PullRequestState, merged: boolean, isDraft: boolean, isInMergeQueue: boolean, reviewDecision: PullRequestReviewDecision | null, milestone: { state: MilestoneState, title: string } | null, author:
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
   | null, comments: { totalCount: number, nodes: Array<{ updatedAt: string, url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null } | null> | null }, reviewRequests: { nodes: Array<{ requestedReviewer:
        | { __typename: 'Bot' }
        | { __typename: 'EnterpriseTeam' }
        | { __typename: 'Mannequin' }
        | { __typename: 'Team' }
        | { __typename: 'User', login: string }
       | null } | null> | null } | null, reviews: { totalCount: number, nodes: Array<{ state: PullRequestReviewState, submittedAt: string | null, url: Link, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null } | null> | null } | null, reviewThreads: { nodes: Array<{ isResolved: boolean, comments: { nodes: Array<{ author:
            | { login: string }
            | { login: string }
            | { login: string }
            | { login: string }
            | { login: string }
           | null } | null> | null } } | null> | null }, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, closingIssuesReferences: { nodes: Array<{ number: number, url: Link } | null> | null } | null, stackEntry: { position: number, stack: { size: number } | null } | null, reactions: { totalCount: number }, reactionGroups: Array<{ content: ReactionContent, reactors: { totalCount: number } }> | null, statusCheckRollup: { state: StatusState, contexts: { checkRunCountsByState: Array<{ state: CheckRunState, count: number }> | null, statusContextCountsByState: Array<{ state: StatusState, count: number }> | null } } | null };

export type PullRequestReviewFieldsFragment = { state: PullRequestReviewState, submittedAt: string | null, url: Link, author:
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
    | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
    | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
   | null };

export type PullRequestReviewThreadConnectionFieldsFragment = { nodes: Array<{ isResolved: boolean, comments: { nodes: Array<{ author:
          | { login: string }
          | { login: string }
          | { login: string }
          | { login: string }
          | { login: string }
         | null } | null> | null } } | null> | null };

export type SearchPullRequestsQueryVariables = Exact<{
  query: string;
  first: number;
}>;


export type SearchPullRequestsQuery = { search: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null } };

export type SearchPullRequestInboxQueryVariables = Exact<{
  needsReview: string;
  teamReview: string;
  drafts: string;
  waiting: string;
  needsAction: string;
  ready: string;
  first: number;
}>;


export type SearchPullRequestInboxQuery = { needsReview: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, teamReview: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, drafts: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, waiting: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, needsAction: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, ready: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null } };

export type PullRequestSearchResultFragment = { issueCount: number, nodes: Array<
    | { __typename: 'App' }
    | { __typename: 'Discussion' }
    | { __typename: 'Issue' }
    | { __typename: 'MarketplaceListing' }
    | { __typename: 'Organization' }
    | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
        | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
        | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
       | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
          | { __typename: 'Organization', login: string, avatarUrl: Link }
          | { __typename: 'User', login: string, avatarUrl: Link }
         }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
    | { __typename: 'Repository' }
    | { __typename: 'User' }
   | null> | null };

export type SearchPullRequestSavedQueryVariables = Exact<{
  authored: string;
  assigned: string;
  involves: string;
  reviewRequests: string;
  first: number;
}>;


export type SearchPullRequestSavedQuery = { authored: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, assigned: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, involves: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, reviewRequests: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null } };

export type SearchPullRequestViewsQueryVariables = Exact<{
  needsReview: string;
  teamReview: string;
  drafts: string;
  waiting: string;
  needsAction: string;
  ready: string;
  authored: string;
  assigned: string;
  involves: string;
  reviewRequests: string;
  done: string;
  first: number;
}>;


export type SearchPullRequestViewsQuery = { needsReview: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, teamReview: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, drafts: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, waiting: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, needsAction: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, ready: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, authored: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, assigned: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, involves: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, reviewRequests: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null }, done: { issueCount: number, nodes: Array<
      | { __typename: 'App' }
      | { __typename: 'Discussion' }
      | { __typename: 'Issue' }
      | { __typename: 'MarketplaceListing' }
      | { __typename: 'Organization' }
      | { __typename: 'PullRequest', id: string, number: number, title: string, url: Link, state: PullRequestState, isDraft: boolean, merged: boolean, updatedAt: string, reviewDecision: PullRequestReviewDecision | null, author:
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Bot' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'EnterpriseUserAccount' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Mannequin' }
          | { login: string, htmlUrl: Link, avatarUrl: Link, type: 'Organization' }
          | { name: string | null, login: string, htmlUrl: Link, avatarUrl: Link, type: 'User' }
         | null, repository: { name: string, nameWithOwner: string, url: Link, owner:
            | { __typename: 'Organization', login: string, avatarUrl: Link }
            | { __typename: 'User', login: string, avatarUrl: Link }
           }, statusCheckRollup: { state: StatusState } | null, labels: { totalCount: number, nodes: Array<{ name: string, color: string } | null> | null } | null, comments: { totalCount: number } }
      | { __typename: 'Repository' }
      | { __typename: 'User' }
     | null> | null } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const AuthorFieldsFragmentDoc = new TypedDocumentString(`
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
    `, {"fragmentName":"AuthorFields"}) as unknown as TypedDocumentString<AuthorFieldsFragment, unknown>;
export const LabelFieldsFragmentDoc = new TypedDocumentString(`
    fragment LabelFields on Label {
  name
  color
}
    `, {"fragmentName":"LabelFields"}) as unknown as TypedDocumentString<LabelFieldsFragment, unknown>;
export const IssueSearchResultFragmentDoc = new TypedDocumentString(`
    fragment IssueSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on Issue {
      id
      number
      title
      url
      state
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}`, {"fragmentName":"IssueSearchResult"}) as unknown as TypedDocumentString<IssueSearchResultFragment, unknown>;
export const ReactionGroupFieldsFragmentDoc = new TypedDocumentString(`
    fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
    `, {"fragmentName":"ReactionGroupFields"}) as unknown as TypedDocumentString<ReactionGroupFieldsFragment, unknown>;
export const CommentFieldsFragmentDoc = new TypedDocumentString(`
    fragment CommentFields on DiscussionComment {
  createdAt
  author {
    ...AuthorFields
  }
  url
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}`, {"fragmentName":"CommentFields"}) as unknown as TypedDocumentString<CommentFieldsFragment, unknown>;
export const DiscussionCommentFieldsFragmentDoc = new TypedDocumentString(`
    fragment DiscussionCommentFields on DiscussionComment {
  ...CommentFields
  replies(last: $lastReplies) {
    totalCount
    nodes {
      ...CommentFields
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment CommentFields on DiscussionComment {
  createdAt
  author {
    ...AuthorFields
  }
  url
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}`, {"fragmentName":"DiscussionCommentFields"}) as unknown as TypedDocumentString<DiscussionCommentFieldsFragment, unknown>;
export const DiscussionDetailsFragmentDoc = new TypedDocumentString(`
    fragment DiscussionDetails on Discussion {
  __typename
  number
  title
  stateReason
  isAnswered @gated(requires: "answeredDiscussion")
  url
  author {
    ...AuthorFields
  }
  comments(last: $lastThreadedComments) {
    totalCount
    nodes {
      ...DiscussionCommentFields
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment CommentFields on DiscussionComment {
  createdAt
  author {
    ...AuthorFields
  }
  url
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment DiscussionCommentFields on DiscussionComment {
  ...CommentFields
  replies(last: $lastReplies) {
    totalCount
    nodes {
      ...CommentFields
    }
  }
}`, {"fragmentName":"DiscussionDetails"}) as unknown as TypedDocumentString<DiscussionDetailsFragment, unknown>;
export const MilestoneFieldsFragmentDoc = new TypedDocumentString(`
    fragment MilestoneFields on Milestone {
  state
  title
}
    `, {"fragmentName":"MilestoneFields"}) as unknown as TypedDocumentString<MilestoneFieldsFragment, unknown>;
export const IssueDetailsFragmentDoc = new TypedDocumentString(`
    fragment IssueDetails on Issue {
  __typename
  number
  title
  url
  state
  stateReason
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  issueType {
    name
    color
  }
  parent @gated(requires: "subIssues") {
    number
    title
    url
  }
  subIssuesSummary @gated(requires: "subIssues") {
    total
    completed
    percentCompleted
  }
  issueFieldValues(first: $firstIssueFieldValues) @gated(requires: "issueFields") {
    nodes {
      __typename
      ... on IssueFieldSingleSelectValue {
        name
        color
        field {
          ... on IssueFieldSingleSelect {
            name
          }
        }
      }
      ... on IssueFieldMultiSelectValue {
        options {
          name
          color
        }
        field {
          ... on IssueFieldMultiSelect {
            name
          }
        }
      }
      ... on IssueFieldTextValue {
        textValue: value
        field {
          ... on IssueFieldText {
            name
          }
        }
      }
      ... on IssueFieldNumberValue {
        numberValue: value
        field {
          ... on IssueFieldNumber {
            name
          }
        }
      }
      ... on IssueFieldDateValue {
        dateValue: value
        field {
          ... on IssueFieldDate {
            name
          }
        }
      }
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment MilestoneFields on Milestone {
  state
  title
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}`, {"fragmentName":"IssueDetails"}) as unknown as TypedDocumentString<IssueDetailsFragment, unknown>;
export const PullRequestReviewFieldsFragmentDoc = new TypedDocumentString(`
    fragment PullRequestReviewFields on PullRequestReview {
  state
  submittedAt
  url
  author {
    ...AuthorFields
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}`, {"fragmentName":"PullRequestReviewFields"}) as unknown as TypedDocumentString<PullRequestReviewFieldsFragment, unknown>;
export const PullRequestReviewThreadConnectionFieldsFragmentDoc = new TypedDocumentString(`
    fragment PullRequestReviewThreadConnectionFields on PullRequestReviewThreadConnection {
  nodes {
    isResolved
    comments(first: 1) {
      nodes {
        author {
          login
        }
      }
    }
  }
}
    `, {"fragmentName":"PullRequestReviewThreadConnectionFields"}) as unknown as TypedDocumentString<PullRequestReviewThreadConnectionFieldsFragment, unknown>;
export const PullRequestDetailsFragmentDoc = new TypedDocumentString(`
    fragment PullRequestDetails on PullRequest {
  __typename
  number
  title
  url
  state
  merged
  isDraft
  isInMergeQueue
  reviewDecision
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      updatedAt
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  reviewRequests(first: 10) {
    nodes {
      requestedReviewer {
        __typename
        ... on User {
          login
        }
        ... on Team {
          __typename
        }
      }
    }
  }
  reviews(last: $lastReviews) {
    totalCount
    nodes {
      ...PullRequestReviewFields
    }
  }
  reviewThreads(first: $firstReviewThreads) {
    ...PullRequestReviewThreadConnectionFields
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  closingIssuesReferences(first: $firstClosingIssues) {
    nodes {
      number
      url
    }
  }
  stackEntry @gated(requires: "stackedPullRequests") {
    position
    stack {
      size
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
  statusCheckRollup {
    state
    contexts {
      checkRunCountsByState {
        state
        count
      }
      statusContextCountsByState {
        state
        count
      }
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment MilestoneFields on Milestone {
  state
  title
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment PullRequestReviewFields on PullRequestReview {
  state
  submittedAt
  url
  author {
    ...AuthorFields
  }
}
fragment PullRequestReviewThreadConnectionFields on PullRequestReviewThreadConnection {
  nodes {
    isResolved
    comments(first: 1) {
      nodes {
        author {
          login
        }
      }
    }
  }
}`, {"fragmentName":"PullRequestDetails"}) as unknown as TypedDocumentString<PullRequestDetailsFragment, unknown>;
export const MergedDetailsQueryTemplateFragmentDoc = new TypedDocumentString(`
    fragment MergedDetailsQueryTemplate on Query {
  repository(owner: $ownerINDEX, name: $nameINDEX) {
    discussion(number: $numberINDEX) @include(if: $isDiscussionNotificationINDEX) {
      ...DiscussionDetails
    }
    issue(number: $numberINDEX) @include(if: $isIssueNotificationINDEX) {
      ...IssueDetails
    }
    pullRequest(number: $numberINDEX) @include(if: $isPullRequestNotificationINDEX) {
      ...PullRequestDetails
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment MilestoneFields on Milestone {
  state
  title
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment DiscussionDetails on Discussion {
  __typename
  number
  title
  stateReason
  isAnswered @gated(requires: "answeredDiscussion")
  url
  author {
    ...AuthorFields
  }
  comments(last: $lastThreadedComments) {
    totalCount
    nodes {
      ...DiscussionCommentFields
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment CommentFields on DiscussionComment {
  createdAt
  author {
    ...AuthorFields
  }
  url
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment DiscussionCommentFields on DiscussionComment {
  ...CommentFields
  replies(last: $lastReplies) {
    totalCount
    nodes {
      ...CommentFields
    }
  }
}
fragment IssueDetails on Issue {
  __typename
  number
  title
  url
  state
  stateReason
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  issueType {
    name
    color
  }
  parent @gated(requires: "subIssues") {
    number
    title
    url
  }
  subIssuesSummary @gated(requires: "subIssues") {
    total
    completed
    percentCompleted
  }
  issueFieldValues(first: $firstIssueFieldValues) @gated(requires: "issueFields") {
    nodes {
      __typename
      ... on IssueFieldSingleSelectValue {
        name
        color
        field {
          ... on IssueFieldSingleSelect {
            name
          }
        }
      }
      ... on IssueFieldMultiSelectValue {
        options {
          name
          color
        }
        field {
          ... on IssueFieldMultiSelect {
            name
          }
        }
      }
      ... on IssueFieldTextValue {
        textValue: value
        field {
          ... on IssueFieldText {
            name
          }
        }
      }
      ... on IssueFieldNumberValue {
        numberValue: value
        field {
          ... on IssueFieldNumber {
            name
          }
        }
      }
      ... on IssueFieldDateValue {
        dateValue: value
        field {
          ... on IssueFieldDate {
            name
          }
        }
      }
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment PullRequestDetails on PullRequest {
  __typename
  number
  title
  url
  state
  merged
  isDraft
  isInMergeQueue
  reviewDecision
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      updatedAt
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  reviewRequests(first: 10) {
    nodes {
      requestedReviewer {
        __typename
        ... on User {
          login
        }
        ... on Team {
          __typename
        }
      }
    }
  }
  reviews(last: $lastReviews) {
    totalCount
    nodes {
      ...PullRequestReviewFields
    }
  }
  reviewThreads(first: $firstReviewThreads) {
    ...PullRequestReviewThreadConnectionFields
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  closingIssuesReferences(first: $firstClosingIssues) {
    nodes {
      number
      url
    }
  }
  stackEntry @gated(requires: "stackedPullRequests") {
    position
    stack {
      size
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
  statusCheckRollup {
    state
    contexts {
      checkRunCountsByState {
        state
        count
      }
      statusContextCountsByState {
        state
        count
      }
    }
  }
}
fragment PullRequestReviewFields on PullRequestReview {
  state
  submittedAt
  url
  author {
    ...AuthorFields
  }
}
fragment PullRequestReviewThreadConnectionFields on PullRequestReviewThreadConnection {
  nodes {
    isResolved
    comments(first: 1) {
      nodes {
        author {
          login
        }
      }
    }
  }
}`, {"fragmentName":"MergedDetailsQueryTemplate"}) as unknown as TypedDocumentString<MergedDetailsQueryTemplateFragment, unknown>;
export const PullRequestSearchResultFragmentDoc = new TypedDocumentString(`
    fragment PullRequestSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on PullRequest {
      id
      number
      title
      url
      state
      isDraft
      merged
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      reviewDecision
      statusCheckRollup {
        state
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}`, {"fragmentName":"PullRequestSearchResult"}) as unknown as TypedDocumentString<PullRequestSearchResultFragment, unknown>;
export const FetchDiscussionByNumberDocument = new TypedDocumentString(`
    query FetchDiscussionByNumber($owner: String!, $name: String!, $number: Int!, $lastThreadedComments: Int, $lastReplies: Int, $firstLabels: Int) {
  repository(owner: $owner, name: $name) {
    discussion(number: $number) {
      ...DiscussionDetails
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment DiscussionDetails on Discussion {
  __typename
  number
  title
  stateReason
  isAnswered @gated(requires: "answeredDiscussion")
  url
  author {
    ...AuthorFields
  }
  comments(last: $lastThreadedComments) {
    totalCount
    nodes {
      ...DiscussionCommentFields
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment CommentFields on DiscussionComment {
  createdAt
  author {
    ...AuthorFields
  }
  url
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment DiscussionCommentFields on DiscussionComment {
  ...CommentFields
  replies(last: $lastReplies) {
    totalCount
    nodes {
      ...CommentFields
    }
  }
}`) as unknown as TypedDocumentString<FetchDiscussionByNumberQuery, FetchDiscussionByNumberQueryVariables>;
export const FetchIssueByNumberDocument = new TypedDocumentString(`
    query FetchIssueByNumber($owner: String!, $name: String!, $number: Int!, $lastComments: Int, $firstLabels: Int, $firstIssueFieldValues: Int) {
  repository(owner: $owner, name: $name) {
    issue(number: $number) {
      ...IssueDetails
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment MilestoneFields on Milestone {
  state
  title
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment IssueDetails on Issue {
  __typename
  number
  title
  url
  state
  stateReason
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  issueType {
    name
    color
  }
  parent @gated(requires: "subIssues") {
    number
    title
    url
  }
  subIssuesSummary @gated(requires: "subIssues") {
    total
    completed
    percentCompleted
  }
  issueFieldValues(first: $firstIssueFieldValues) @gated(requires: "issueFields") {
    nodes {
      __typename
      ... on IssueFieldSingleSelectValue {
        name
        color
        field {
          ... on IssueFieldSingleSelect {
            name
          }
        }
      }
      ... on IssueFieldMultiSelectValue {
        options {
          name
          color
        }
        field {
          ... on IssueFieldMultiSelect {
            name
          }
        }
      }
      ... on IssueFieldTextValue {
        textValue: value
        field {
          ... on IssueFieldText {
            name
          }
        }
      }
      ... on IssueFieldNumberValue {
        numberValue: value
        field {
          ... on IssueFieldNumber {
            name
          }
        }
      }
      ... on IssueFieldDateValue {
        dateValue: value
        field {
          ... on IssueFieldDate {
            name
          }
        }
      }
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}`) as unknown as TypedDocumentString<FetchIssueByNumberQuery, FetchIssueByNumberQueryVariables>;
export const SearchIssuesDocument = new TypedDocumentString(`
    query SearchIssues($query: String!, $first: Int!) {
  search(query: $query, type: ISSUE, first: $first) {
    ...IssueSearchResult
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment IssueSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on Issue {
      id
      number
      title
      url
      state
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}`) as unknown as TypedDocumentString<SearchIssuesQuery, SearchIssuesQueryVariables>;
export const SearchIssueViewsDocument = new TypedDocumentString(`
    query SearchIssueViews($assigned: String!, $created: String!, $mentioned: String!, $involves: String!, $first: Int!) {
  assigned: search(query: $assigned, type: ISSUE, first: $first) {
    ...IssueSearchResult
  }
  created: search(query: $created, type: ISSUE, first: $first) {
    ...IssueSearchResult
  }
  mentioned: search(query: $mentioned, type: ISSUE, first: $first) {
    ...IssueSearchResult
  }
  involves: search(query: $involves, type: ISSUE, first: $first) {
    ...IssueSearchResult
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment IssueSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on Issue {
      id
      number
      title
      url
      state
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}`) as unknown as TypedDocumentString<SearchIssueViewsQuery, SearchIssueViewsQueryVariables>;
export const FetchMergedDetailsTemplateDocument = new TypedDocumentString(`
    query FetchMergedDetailsTemplate($ownerINDEX: String!, $nameINDEX: String!, $numberINDEX: Int!, $isDiscussionNotificationINDEX: Boolean!, $isIssueNotificationINDEX: Boolean!, $isPullRequestNotificationINDEX: Boolean!, $lastComments: Int, $lastThreadedComments: Int, $lastReplies: Int, $lastReviews: Int, $firstReviewThreads: Int, $firstLabels: Int, $firstClosingIssues: Int, $firstIssueFieldValues: Int) {
  ...MergedDetailsQueryTemplate
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment MilestoneFields on Milestone {
  state
  title
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment DiscussionDetails on Discussion {
  __typename
  number
  title
  stateReason
  isAnswered @gated(requires: "answeredDiscussion")
  url
  author {
    ...AuthorFields
  }
  comments(last: $lastThreadedComments) {
    totalCount
    nodes {
      ...DiscussionCommentFields
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment CommentFields on DiscussionComment {
  createdAt
  author {
    ...AuthorFields
  }
  url
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment DiscussionCommentFields on DiscussionComment {
  ...CommentFields
  replies(last: $lastReplies) {
    totalCount
    nodes {
      ...CommentFields
    }
  }
}
fragment IssueDetails on Issue {
  __typename
  number
  title
  url
  state
  stateReason
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  issueType {
    name
    color
  }
  parent @gated(requires: "subIssues") {
    number
    title
    url
  }
  subIssuesSummary @gated(requires: "subIssues") {
    total
    completed
    percentCompleted
  }
  issueFieldValues(first: $firstIssueFieldValues) @gated(requires: "issueFields") {
    nodes {
      __typename
      ... on IssueFieldSingleSelectValue {
        name
        color
        field {
          ... on IssueFieldSingleSelect {
            name
          }
        }
      }
      ... on IssueFieldMultiSelectValue {
        options {
          name
          color
        }
        field {
          ... on IssueFieldMultiSelect {
            name
          }
        }
      }
      ... on IssueFieldTextValue {
        textValue: value
        field {
          ... on IssueFieldText {
            name
          }
        }
      }
      ... on IssueFieldNumberValue {
        numberValue: value
        field {
          ... on IssueFieldNumber {
            name
          }
        }
      }
      ... on IssueFieldDateValue {
        dateValue: value
        field {
          ... on IssueFieldDate {
            name
          }
        }
      }
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
}
fragment MergedDetailsQueryTemplate on Query {
  repository(owner: $ownerINDEX, name: $nameINDEX) {
    discussion(number: $numberINDEX) @include(if: $isDiscussionNotificationINDEX) {
      ...DiscussionDetails
    }
    issue(number: $numberINDEX) @include(if: $isIssueNotificationINDEX) {
      ...IssueDetails
    }
    pullRequest(number: $numberINDEX) @include(if: $isPullRequestNotificationINDEX) {
      ...PullRequestDetails
    }
  }
}
fragment PullRequestDetails on PullRequest {
  __typename
  number
  title
  url
  state
  merged
  isDraft
  isInMergeQueue
  reviewDecision
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      updatedAt
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  reviewRequests(first: 10) {
    nodes {
      requestedReviewer {
        __typename
        ... on User {
          login
        }
        ... on Team {
          __typename
        }
      }
    }
  }
  reviews(last: $lastReviews) {
    totalCount
    nodes {
      ...PullRequestReviewFields
    }
  }
  reviewThreads(first: $firstReviewThreads) {
    ...PullRequestReviewThreadConnectionFields
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  closingIssuesReferences(first: $firstClosingIssues) {
    nodes {
      number
      url
    }
  }
  stackEntry @gated(requires: "stackedPullRequests") {
    position
    stack {
      size
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
  statusCheckRollup {
    state
    contexts {
      checkRunCountsByState {
        state
        count
      }
      statusContextCountsByState {
        state
        count
      }
    }
  }
}
fragment PullRequestReviewFields on PullRequestReview {
  state
  submittedAt
  url
  author {
    ...AuthorFields
  }
}
fragment PullRequestReviewThreadConnectionFields on PullRequestReviewThreadConnection {
  nodes {
    isResolved
    comments(first: 1) {
      nodes {
        author {
          login
        }
      }
    }
  }
}`) as unknown as TypedDocumentString<FetchMergedDetailsTemplateQuery, FetchMergedDetailsTemplateQueryVariables>;
export const FetchPullRequestByNumberDocument = new TypedDocumentString(`
    query FetchPullRequestByNumber($owner: String!, $name: String!, $number: Int!, $firstLabels: Int, $lastComments: Int, $lastReviews: Int, $firstReviewThreads: Int, $firstClosingIssues: Int) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      ...PullRequestDetails
    }
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment MilestoneFields on Milestone {
  state
  title
}
fragment ReactionGroupFields on ReactionGroup {
  content
  reactors {
    totalCount
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment PullRequestDetails on PullRequest {
  __typename
  number
  title
  url
  state
  merged
  isDraft
  isInMergeQueue
  reviewDecision
  milestone {
    ...MilestoneFields
  }
  author {
    ...AuthorFields
  }
  comments(last: $lastComments) {
    totalCount
    nodes {
      updatedAt
      url
      author {
        ...AuthorFields
      }
      reactions {
        totalCount
      }
      reactionGroups {
        ...ReactionGroupFields
      }
    }
  }
  reviewRequests(first: 10) {
    nodes {
      requestedReviewer {
        __typename
        ... on User {
          login
        }
        ... on Team {
          __typename
        }
      }
    }
  }
  reviews(last: $lastReviews) {
    totalCount
    nodes {
      ...PullRequestReviewFields
    }
  }
  reviewThreads(first: $firstReviewThreads) {
    ...PullRequestReviewThreadConnectionFields
  }
  labels(first: $firstLabels) {
    totalCount
    nodes {
      ...LabelFields
    }
  }
  closingIssuesReferences(first: $firstClosingIssues) {
    nodes {
      number
      url
    }
  }
  stackEntry @gated(requires: "stackedPullRequests") {
    position
    stack {
      size
    }
  }
  reactions {
    totalCount
  }
  reactionGroups {
    ...ReactionGroupFields
  }
  statusCheckRollup {
    state
    contexts {
      checkRunCountsByState {
        state
        count
      }
      statusContextCountsByState {
        state
        count
      }
    }
  }
}
fragment PullRequestReviewFields on PullRequestReview {
  state
  submittedAt
  url
  author {
    ...AuthorFields
  }
}
fragment PullRequestReviewThreadConnectionFields on PullRequestReviewThreadConnection {
  nodes {
    isResolved
    comments(first: 1) {
      nodes {
        author {
          login
        }
      }
    }
  }
}`) as unknown as TypedDocumentString<FetchPullRequestByNumberQuery, FetchPullRequestByNumberQueryVariables>;
export const SearchPullRequestsDocument = new TypedDocumentString(`
    query SearchPullRequests($query: String!, $first: Int!) {
  search(query: $query, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment PullRequestSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on PullRequest {
      id
      number
      title
      url
      state
      isDraft
      merged
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      reviewDecision
      statusCheckRollup {
        state
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}`) as unknown as TypedDocumentString<SearchPullRequestsQuery, SearchPullRequestsQueryVariables>;
export const SearchPullRequestInboxDocument = new TypedDocumentString(`
    query SearchPullRequestInbox($needsReview: String!, $teamReview: String!, $drafts: String!, $waiting: String!, $needsAction: String!, $ready: String!, $first: Int!) {
  needsReview: search(query: $needsReview, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  teamReview: search(query: $teamReview, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  drafts: search(query: $drafts, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  waiting: search(query: $waiting, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  needsAction: search(query: $needsAction, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  ready: search(query: $ready, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment PullRequestSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on PullRequest {
      id
      number
      title
      url
      state
      isDraft
      merged
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      reviewDecision
      statusCheckRollup {
        state
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}`) as unknown as TypedDocumentString<SearchPullRequestInboxQuery, SearchPullRequestInboxQueryVariables>;
export const SearchPullRequestSavedDocument = new TypedDocumentString(`
    query SearchPullRequestSaved($authored: String!, $assigned: String!, $involves: String!, $reviewRequests: String!, $first: Int!) {
  authored: search(query: $authored, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  assigned: search(query: $assigned, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  involves: search(query: $involves, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  reviewRequests: search(query: $reviewRequests, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment PullRequestSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on PullRequest {
      id
      number
      title
      url
      state
      isDraft
      merged
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      reviewDecision
      statusCheckRollup {
        state
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}`) as unknown as TypedDocumentString<SearchPullRequestSavedQuery, SearchPullRequestSavedQueryVariables>;
export const SearchPullRequestViewsDocument = new TypedDocumentString(`
    query SearchPullRequestViews($needsReview: String!, $teamReview: String!, $drafts: String!, $waiting: String!, $needsAction: String!, $ready: String!, $authored: String!, $assigned: String!, $involves: String!, $reviewRequests: String!, $done: String!, $first: Int!) {
  needsReview: search(query: $needsReview, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  teamReview: search(query: $teamReview, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  drafts: search(query: $drafts, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  waiting: search(query: $waiting, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  needsAction: search(query: $needsAction, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  ready: search(query: $ready, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  authored: search(query: $authored, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  assigned: search(query: $assigned, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  involves: search(query: $involves, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  reviewRequests: search(query: $reviewRequests, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
  done: search(query: $done, type: ISSUE, first: $first) {
    ...PullRequestSearchResult
  }
}
    fragment AuthorFields on Actor {
  login
  htmlUrl: url
  avatarUrl: avatarUrl
  type: __typename
  ... on EnterpriseUserAccount {
    name
  }
  ... on User {
    name
  }
}
fragment LabelFields on Label {
  name
  color
}
fragment PullRequestSearchResult on SearchResultItemConnection {
  issueCount
  nodes {
    __typename
    ... on PullRequest {
      id
      number
      title
      url
      state
      isDraft
      merged
      updatedAt
      author {
        ...AuthorFields
      }
      repository {
        name
        nameWithOwner
        url
        owner {
          login
          avatarUrl
          __typename
        }
      }
      reviewDecision
      statusCheckRollup {
        state
      }
      labels(first: 5) {
        totalCount
        nodes {
          ...LabelFields
        }
      }
      comments {
        totalCount
      }
    }
  }
}`) as unknown as TypedDocumentString<SearchPullRequestViewsQuery, SearchPullRequestViewsQueryVariables>;