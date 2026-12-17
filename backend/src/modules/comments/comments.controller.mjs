import {
  listComments,
  createComment,
  deleteComment,
} from "./comments.service.mjs";

export const listCommentsHandler = async (req, res) => {
  const { data, meta } = await listComments(
    Number(req.params.id),
    req.user?.id,
    req.query,
  );
  res.status(200).json({ status: "success", results: data.length, meta, data });
};

export const createCommentHandler = async (req, res) => {
  const data = await createComment(
    req.user.id,
    Number(req.params.id),
    req.body,
  );
  res.status(201).json({ status: "success", data });
};

export const deleteCommentHandler = async (req, res) => {
  const data = await deleteComment(
    req.user.id,
    Number(req.params.id),
    Number(req.params.commentId),
  );
  res.status(200).json({ status: "success", data });
};
