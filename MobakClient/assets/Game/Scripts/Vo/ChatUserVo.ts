
export class ChatUserVo{
    public userId: number=0;
    public nickName:string='';
    public level: number=0;
    public cCharacterId: number=0;
    public status:number=2;
    public time:number=0;
    public avatar:string = '';
    constructor(userId: number, nickName:string, level: number, cCharacterId: number, status:number, time:any, avatar: string){
        this.userId=userId;
        this.nickName=nickName;
        this.level=level;
        this.cCharacterId=cCharacterId;
        this.status=status;
        this.time=time;
        this.avatar = avatar;
    }
}