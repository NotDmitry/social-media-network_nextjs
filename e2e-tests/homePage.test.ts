import { expect, test } from '@playwright/test';
import authenticationTranslations from '../src/shared/i18n/locales/en/authentication.json' with { type: 'json' };
import homePageTranslations from '../src/shared/i18n/locales/en/homePage.json' with { type: 'json' };
import postsTranslations from '../src/shared/i18n/locales/en/posts.json' with { type: 'json' };

function parseActivityCount(textContent: string | null) {
  return Number(textContent?.match(/\d+/)?.[0]);
}

const quickPostPlaceholder = homePageTranslations.quickPost.input.post.placeholder;
const quickPostButtonLabel = homePageTranslations.quickPost.button.default;
const likeButtonLabel = postsTranslations.post.like.action;
const toggleCommentsButtonLabel = postsTranslations.post.comments.toggle;

test.describe('Home Page guest actions', () => {
  test('disables like action', async ({ page }) => {
    // Arrange
    await page.goto('/en');
    const firstPost = page.getByRole('article').first();
    const likeButton = firstPost.getByRole('button', { name: likeButtonLabel });

    // Assert
    await expect(likeButton).toBeVisible();
    await expect(likeButton).toBeDisabled();
  });

  test('shows posts without quick post creation form', async ({ page }) => {
    // Arrange
    await page.goto('/en');
    const quickPostInput = page.getByPlaceholder(quickPostPlaceholder);
    const quickPostButton = page.getByRole('button', { name: quickPostButtonLabel });
    const firstPost = page.getByRole('article').first();

    // Assert
    await expect(quickPostInput).not.toBeAttached();
    await expect(quickPostButton).not.toBeAttached();
    await expect(firstPost).toBeVisible();
  });

  test('disables comments', async ({ page }) => {
    // Arrange
    await page.goto('/en');
    const firstPost = page.getByRole('article').first();
    const toggleCommentsButton = firstPost.getByRole('button', { name: toggleCommentsButtonLabel });

    // Assert
    await expect(toggleCommentsButton).toBeVisible();
    await expect(toggleCommentsButton).toBeDisabled();
  });
});

test.describe('Home Page new authenticated user\'s actions', () => {
  const fullNameInputLabel = authenticationTranslations.signUp.input.fullName.label;
  const emailInputLabel = authenticationTranslations.signUp.input.email.label;
  const passwordInputLabel = authenticationTranslations.signUp.input.password.label;
  const repeatPasswordInputLabel = authenticationTranslations.signUp.input.repeatPassword.label;
  const signUpButtonLabel = authenticationTranslations.signUp.button.default;

  const testFullName = 'John Doe';
  const testPassword = '12345678';

  test.beforeEach(async ({ page }) => {
    await page.goto('/en/sign-up');
    const testEmail = `test.user.${crypto.randomUUID()}@example.com`;
    const fullNameInput = page.getByRole('textbox', { name: fullNameInputLabel });
    const emailInput = page.getByRole('textbox', { name: emailInputLabel });
    const passwordInput = page.getByRole('textbox', { name: passwordInputLabel, exact: true });
    const repeatPasswordInput = page.getByRole('textbox', { name: repeatPasswordInputLabel });
    const signUpButton = page.getByRole('button', { name: signUpButtonLabel });

    await fullNameInput.fill(testFullName);
    await emailInput.fill(testEmail);
    await passwordInput.fill(testPassword);
    await repeatPasswordInput.fill(testPassword);
    await signUpButton.click();

    await expect(page).toHaveURL(/\/en$/);
  });

  test('increases the number of likes by 1 after the click', async ({ page }) => {
    // Arrange
    const firstPost = page.getByRole('article').first();
    const likeButton = firstPost.getByRole('button', { name: likeButtonLabel });

    // Assert
    await expect(likeButton).toBeVisible();
    await expect(likeButton).toBeEnabled();
    await expect(likeButton).toContainText(/\d+/);
    const initialLikesCount = parseActivityCount(await likeButton.textContent());

    // Act
    await likeButton.click();

    // Assert
    const likesCountAfterClick = parseActivityCount(await likeButton.textContent());
    expect(likesCountAfterClick).toBe(initialLikesCount + 1);

    // Act
    await page.reload();

    // Assert
    const likesCountAfterReload = parseActivityCount(await likeButton.textContent());
    expect(likesCountAfterReload).toBe(likesCountAfterClick);
  });

  test('creates a new post with the description from quick post input field', async ({ page }) => {
    // Arrange
    const createPostModalTitle = postsTranslations.createPost.title;
    const postTitleInputLabel = postsTranslations.createPost.input.title.label;
    const postDescriptionInputLabel = postsTranslations.createPost.input.description.label;
    const createPostButtonLabel = postsTranslations.createPost.button.default;

    const testPostId = crypto.randomUUID();
    const testPostTitle = `Test post title with unique ${testPostId}`;
    const testPostDescription = `Test post description with unique ${testPostId}`;

    const quickPostInput = page.getByPlaceholder(quickPostPlaceholder);
    const quickPostButton = page.getByRole('button', { name: quickPostButtonLabel });
    const createPostModal = page.getByRole('dialog').filter({
      has: page.getByText(createPostModalTitle, { exact: true }),
    });
    const postTitleInput = createPostModal.getByRole('textbox', { name: postTitleInputLabel });
    const postDescriptionInput = createPostModal.getByRole('textbox', { name: postDescriptionInputLabel });
    const createPostButton = createPostModal.getByRole('button', { name: createPostButtonLabel });
    const firstInitialPost = page.getByRole('article').first();
    const newPost = page.getByRole('article').first().filter({
      has: page.getByText(testPostDescription),
    });

    // Assert
    await expect(quickPostInput).toBeVisible();
    await expect(quickPostButton).toBeVisible();
    await expect(firstInitialPost).toBeVisible();
    await expect(newPost).not.toBeAttached();

    // Act
    await quickPostInput.fill(testPostDescription);
    await quickPostButton.click();

    // Assert
    await expect(createPostModal).toBeVisible();
    await expect(postTitleInput).toBeVisible();
    await expect(postDescriptionInput).toBeVisible();
    await expect(postDescriptionInput).toHaveValue(testPostDescription);
    await expect(createPostButton).toBeVisible();

    // Act
    await postTitleInput.fill(testPostTitle);
    await createPostButton.click();

    // Assert
    await expect(newPost).toBeVisible();

    // Act
    await page.reload();

    // Assert
    await expect(newPost).toBeVisible();
  });

  test('creates and deletes a new comment', async ({ page }) => {
    // Arrange
    const commentInputLabel = postsTranslations.comment.create.input.comment.label;
    const createCommentButtonLabel = postsTranslations.comment.create.button.default;
    const deleteCommentButtonLabel = postsTranslations.comment.delete.action;
    const deleteSuccessAlertMessage = postsTranslations.comment.delete.alert.success;

    const testCommentId = crypto.randomUUID();
    const testComment = `Test comment with unique ${testCommentId}`;

    const firstPost = page.getByRole('article').first();
    const toggleCommentsButton = firstPost.getByRole('button', { name: toggleCommentsButtonLabel });
    const commentInput = firstPost.getByRole('textbox', { name: commentInputLabel });
    const createCommentButton = firstPost.getByRole('button', { name: createCommentButtonLabel });
    const newComment = firstPost.getByText(testComment);
    const deleteCommentButton = firstPost.getByRole('button', { name: deleteCommentButtonLabel });
    const deleteSuccessAlert = page.getByText(deleteSuccessAlertMessage);

    // Assert
    await expect(toggleCommentsButton).toBeVisible();
    await expect(commentInput).toBeVisible();
    await expect(createCommentButton).toBeVisible();
    await expect(deleteCommentButton).not.toBeAttached();
    await expect(toggleCommentsButton).toContainText(/\d+/);
    await expect(newComment).not.toBeAttached();
    const initialCommentsCount = parseActivityCount(await toggleCommentsButton.textContent());

    // Act
    await toggleCommentsButton.click();
    await commentInput.fill(testComment);
    await createCommentButton.click();

    // Assert
    await expect(newComment).toBeVisible();
    await expect(deleteCommentButton).toBeVisible();
    const commentsCountAfterCreation = parseActivityCount(await toggleCommentsButton.textContent());
    expect(commentsCountAfterCreation).toBe(initialCommentsCount + 1);

    // Act
    await deleteCommentButton.click();

    // Assert
    await expect(deleteSuccessAlert).toBeVisible();
    await expect(newComment).not.toBeAttached();
    const commentsCountAfterDeletion = parseActivityCount(await toggleCommentsButton.textContent());
    expect(commentsCountAfterDeletion).toBe(initialCommentsCount);

    // Act
    await page.reload();
    await toggleCommentsButton.click();

    // Assert
    await expect(newComment).not.toBeAttached();
    const commentsCountAfterReload = parseActivityCount(await toggleCommentsButton.textContent());
    expect(commentsCountAfterReload).toBe(initialCommentsCount);
  });
});
