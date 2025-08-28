import Post from '../models/Post.js'
import { StatusCodes } from 'http-status-codes'

export const create = async (req, res) => {
  try {
    const post = await Post.create({ ...req.body, userId: req.user._id })
    res.status(StatusCodes.CREATED).json(post)
  } catch (error) {
    res.status(StatusCodes.BAD_REQUEST).json({ message: error.message })
  }
}

export const getAll = async (req, res) => {
  try {
    const posts = await Post.find({ userId: req.user._id })
    res.json(posts)
  } catch (error) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: error.message })
  }
}

export const getById = async (req, res) => {
  try {
    const post = await Post.findOne({ _id: req.params.id, userId: req.user._id })
    if (!post) return res.status(StatusCodes.NOT_FOUND).json({ message: 'Post not found' })
    res.json(post)
  } catch (error) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: error.message })
  }
}

export const update = async (req, res) => {
  try {
    const post = await Post.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true },
    )
    if (!post) return res.status(StatusCodes.NOT_FOUND).json({ message: 'Post not found' })
    res.json(post)
  } catch (error) {
    res.status(StatusCodes.BAD_REQUEST).json({ message: error.message })
  }
}

export const remove = async (req, res) => {
  try {
    const post = await Post.findOneAndDelete({ _id: req.params.id, userId: req.user._id })
    if (!post) return res.status(StatusCodes.NOT_FOUND).json({ message: 'Post not found' })
    res.status(StatusCodes.OK).json({ message: 'Post deleted' })
  } catch (error) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: error.message })
  }
}

// 新增：根據地區查詢貼文
export const getByLocation = async (req, res) => {
  try {
    const { location } = req.query // 從查詢參數獲取 location
    if (!location) {
      return res.status(StatusCodes.BAD_REQUEST).json({ message: 'Location is required' })
    }
    const posts = await Post.find({
      userId: req.user._id,
      location: { $regex: new RegExp(location, 'i') },
    })
    if (posts.length === 0) {
      return res.status(StatusCodes.NOT_FOUND).json({ message: 'No posts found for this location' })
    }
    res.json(posts)
  } catch (error) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: error.message })
  }
}
