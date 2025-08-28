//back/index.js
import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import { StatusCodes } from 'http-status-codes'
import cors from 'cors'
import userRouter from './routes/user.js'
import resumeRouter from './routes/resume.js' // 新增 resume 路由
import jobRouter from './routes/job.js'
import postRouter from './routes/post.js'
import invitationsRouter from './routes/invitations.js' // 邀請路由
import notificationsRouter from './routes/notifications.js' // 通知路由
import applicationsRouter from './routes/applications.js' // 應徵路由
import './passport.js'

mongoose
  .connect(process.env.DB_URL)
  .then(() => {
    console.log('資料庫連線成功')
  })
  .catch((error) => {
    console.log('資料庫連線失敗')
    console.error('資料庫連線失敗', error)
  })

const app = express()

//Cors前端才能串到後端，跨域
app.use(cors())

app.use(express.json())
app.use((error, req, res, _next) => {
  res.status(StatusCodes.BAD_REQUEST).json({
    success: false,
    message: 'JSON 格式錯誤',
  })
})

app.use('/user', userRouter)
app.use('/resumes', resumeRouter)
app.use('/jobs', jobRouter)
app.use('/posts', postRouter)
app.use('/invitations', invitationsRouter) // 註冊邀請路由
app.use('/notifications', notificationsRouter) // 註冊通知路由
app.use('/applications', applicationsRouter) // 註冊應徵路由

// 處理未定義的路由
app.all(/.*/, (req, res) => {
  res.status(StatusCodes.NOT_FOUND).json({
    success: false,
    message: '找不到該路由',
  })
})

app.listen(4000, () => {
  console.log('伺服器啟動')
})
