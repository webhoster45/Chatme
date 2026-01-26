const express=require('express');
const PORT=process.env.PORT||3500;
const jwt=require('jsonwebtoken');
const cors=require('cors');
const app=express();
const path=require('path');
const http=require('http').createServer(app);
const {Server}=require('socket.io');
const io=new Server(http);
const fs=require('fs').promises;

const usersocketmap={};

app.use(express.static('./public'))
app.use(cors('*'))
app.use(express.urlencoded({extended:true}));
app.use(express.json())

const getPath=(file)=>path.join(__dirname,file);

async function readJSON(file){
  try{
const data=await fs.readFile(getPath(file),'utf8');
return JSON.parse(data||'[]')
  }catch(err){
    if(err.code==='ENOENT'){
      await fs.writeFile(getPath(file),'[]');
      return [];
    }

    throw err;
  }
}

async function writeJSON(file){
await fs.writeFile(getPath(file))
JSON.stringify(data,null,2)
}

function verifyToken(req,res,next){
const authheader=req.headers.authorization;
if(!authheader) return res.sendStatus(401);
const token

}

io.on('connection',(socket)=>{
  console.log('Socket connected',socket.id)
  socket.on('register',(token)=>{
    jwt.verify
  })
})

app.get('/index',verifytoken,(req,res)=>{
jwt.verify(req.token,'asecret',(err,authdata)=>{
  if(err){
    res.status(403)
  }
  else{
    res.sendFile(path.join(__dirname,'views','index.html'))
  }
})
})

// app.get('/index',(req,res)=>{
//   res.send('<h1>Hi</h1>')
// })

app.get('/',(req,res)=>{
res.redirect('/loginpage')
res.status(301)
})

app.post('/login',(req,res)=>{
  let username=req.body.name;
  let password=req.body.password;
  let id=req.body.id;
  let user={username,id}  
  jwt.sign({user},'asecret',(err,token)=>{
    if(err) console.log(err);
    res.json({token,location:"/index"})
  })
})

app.get('/loginpage',(req,res)=>{
  res.sendFile(path.join(__dirname,'views','loginpage.html'))
})

app.use((req,res)=>{
  res.status(404);
  res.send('<center><h3>This is the 404 page</h3></center>')
})

app.listen(PORT,()=>{
  console.log(`Listening for requests on port ${PORT}`)
})