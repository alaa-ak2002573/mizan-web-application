import prisma from "@/lib/prisma";
import userRepo from "./UserRepo";

class CommentRepo {
  async getComments(sectionCRN) {
    const comments = await prisma.comment.findMany({
      where: { sectionCRN },
      include: { author: true },
      orderBy: { createdDate: "asc" },
    });

    return comments.map((comment) => ({
      ...comment,
      createdDate: comment.createdDate.toISOString().split("T")[0],
      authorName: `${comment.author.firstName} ${comment.author.lastName}`,
    }));
  }


  async getCommentReplies(commentId) {
    const replies = await prisma.comment.findMany({
      where: { replyToCommentId: commentId },
      include: { author: true },
      orderBy: { createdDate: "asc" },
    });

    return replies.map((reply) => ({
      ...reply,
      createdDate: reply.createdDate.toISOString().split("T")[0],
      authorName: `${reply.author.firstName} ${reply.author.lastName}`,
    }));
  }


  async addComment(comment) {
    const newComment = await prisma.comment.create({
      data: {
        title: comment.title,
        content: comment.content,
        sectionCRN: comment.sectionCRN,
        authorId: comment.authorId,
        replyToCommentId: comment.replyToCommentId || null,
        createdDate: new Date(),
        assessmentId: comment.assessmentId || null,
      },
    });

    return newComment;
  }

  async deleteComment(commentId) {
    await prisma.comment.deleteMany({
      where: {
        OR: [
          { id: commentId },
          { replyToCommentId: commentId },
        ],
      },
    });
  }
}

export default new CommentRepo();
