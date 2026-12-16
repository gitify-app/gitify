import type { Reason, TypeDetails } from '../../types';

import i18n from '../../i18n';

// Filter lists need every reason, but a notification row only needs its own.
const reasonDetails: Record<Reason, TypeDetails> = {
  get agent_session_finished() {
    return {
      title: i18n.t('reasons.agent_session_finished', 'Agent Session Finished'),
      description: i18n.t(
        'reasons.agent_session_finished_description',
        'A GitHub Copilot cloud agent session finished running.',
      ),
    };
  },
  get approval_requested() {
    return {
      title: i18n.t('reasons.approval_requested', 'Approval Requested'),
      description: i18n.t(
        'reasons.approval_requested_description',
        'You were requested to review and approve a deployment.',
      ),
    };
  },
  get assign() {
    return {
      title: i18n.t('reasons.assign', 'Assigned'),
      description: i18n.t('reasons.assign_description', 'You were assigned to the issue.'),
    };
  },
  get author() {
    return {
      title: i18n.t('reasons.author', 'Authored'),
      description: i18n.t('reasons.author_description', 'You created the thread.'),
    };
  },
  get ci_activity() {
    return {
      title: i18n.t('reasons.ci_activity', 'Workflow Run Completed'),
      description: i18n.t(
        'reasons.ci_activity_description',
        'A GitHub Actions workflow run was triggered for your repository.',
      ),
    };
  },
  get comment() {
    return {
      title: i18n.t('reasons.comment', 'Commented'),
      description: i18n.t('reasons.comment_description', 'You commented on the thread.'),
    };
  },
  get invitation() {
    return {
      title: i18n.t('reasons.invitation', 'Invitation Received'),
      description: i18n.t(
        'reasons.invitation_description',
        'You accepted an invitation to contribute to the repository.',
      ),
    };
  },
  get manual() {
    return {
      title: i18n.t('reasons.manual', 'Updated'),
      description: i18n.t(
        'reasons.manual_description',
        'You subscribed to the thread (via an issue or pull request).',
      ),
    };
  },
  get member_feature_requested() {
    return {
      title: i18n.t('reasons.member_feature_requested', 'Member Feature Requested'),
      description: i18n.t(
        'reasons.member_feature_requested_description',
        'Organization members have requested to enable a feature such as Draft Pull Requests or Copilot.',
      ),
    };
  },
  get mention() {
    return {
      title: i18n.t('reasons.mention', 'Mentioned'),
      description: i18n.t(
        'reasons.mention_description',
        'You were specifically @mentioned in the content.',
      ),
    };
  },
  get review_requested() {
    return {
      title: i18n.t('reasons.review_requested', 'Review Requested'),
      description: i18n.t(
        'reasons.review_requested_description',
        "You, or a team you're a member of, were requested to review a pull request.",
      ),
    };
  },
  get security_advisory_credit() {
    return {
      title: i18n.t('reasons.security_advisory_credit', 'Security Advisory Credit Received'),
      description: i18n.t(
        'reasons.security_advisory_credit_description',
        'You were credited for contributing to a security advisory.',
      ),
    };
  },
  get security_alert() {
    return {
      title: i18n.t('reasons.security_alert', 'Security Alert Received'),
      description: i18n.t(
        'reasons.security_alert_description',
        'GitHub discovered a security vulnerability in your repository.',
      ),
    };
  },
  get state_change() {
    return {
      title: i18n.t('reasons.state_change', 'State Changed'),
      description: i18n.t(
        'reasons.state_change_description',
        'You changed the thread state (for example, closing an issue or merging a pull request).',
      ),
    };
  },
  get subscribed() {
    return {
      title: i18n.t('reasons.subscribed', 'Updated'),
      description: i18n.t('reasons.subscribed_description', "You're watching the repository."),
    };
  },
  get team_mention() {
    return {
      title: i18n.t('reasons.team_mention', 'Team Mentioned'),
      description: i18n.t(
        'reasons.team_mention_description',
        'You were on a team that was mentioned.',
      ),
    };
  },
};

export function getReasonTypeDetails(): Record<Reason, TypeDetails> {
  return reasonDetails;
}

export function getUnknownReasonDetails(): TypeDetails {
  return {
    title: i18n.t('reasons.unknown', 'Unknown'),
    description: i18n.t(
      'reasons.unknown_description',
      'The reason for this notification is not supported by the app.',
    ),
  };
}

export function getReasonDetails(reason: Reason): TypeDetails {
  return Object.hasOwn(reasonDetails, reason) ? reasonDetails[reason] : getUnknownReasonDetails();
}
