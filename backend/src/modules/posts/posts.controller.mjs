import {
  listPublicPosts,
  listFollowingPosts,
  createPost,
  deletePost,
  likePost,
  unlikePost,
} from "./posts.service.mjs";

const sendList = (res, { data, meta }) =>
  res.status(200).json({ status: "success", results: data.length, meta, data });

export const listPostsHandler = async (req, res) =>
  sendList(res, await listPublicPosts(req.user?.id, req.query));

export const listFollowingPostsHandler = async (req, res) =>
  sendList(res, await listFollowingPosts(req.user.id, req.query));

export const createPostHandler = async (req, res) => {
  const data = await createPost(req.user.id, req.body);
  res.status(201).json({ status: "success", data });
};

export const deletePostHandler = async (req, res) => {
  const data = await deletePost(req.user.id, Number(req.params.id));
  res.status(200).json({ status: "success", data });
};

export const likePostHandler = async (req, res) => {
  const data = await likePost(req.user.id, Number(req.params.id));
  res.status(200).json({ status: "success", data });
};

export const unlikePostHandler = async (req, res) => {
  const data = await unlikePost(req.user.id, Number(req.params.id));
  res.status(200).json({ status: "success", data });
};
