import { sys } from "cc";
import { User } from "../Models/User";

export class LocalStorageUtil{

    public static readonly privateMessagesKey="privateMessagesKey"; 
    public static readonly allFrameHandlesKey="allFrameHandlesKey"; 
    public static readonly userId:string='userId';
    public static readonly compLastMsgTime='compLastMsgTime';  
    public static readonly roomLastMsgTime='roomLastMsgTime';
    public static readonly privateLastMsgTime='privateLastMsgTime';
    public static readonly stateRecordKey="stateRecordKey";
    public static readonly taskRedPoint="taskRedPoint";  
    public static readonly testUser = "testUser";  
    public static readonly testRoom = "testRoom";  

    // Added by kky1106
    public static readonly KEY_ROOM_TYPES = "RoomTypes";
    public static readonly KEY_ROOM_TYPES_MAX_UT = "RoomTypes_Max_Ut";
    // ---end

    // Added by vincent at 31/10/2025
    public static readonly KEY_HELP = "HELP";
    public static readonly KEY_HELP_MAX_UT = "HELP_Max_Ut";
    // ---end

    // Added by kky1106
    public static readonly KEY_SYS = "Sys";
    public static readonly KEY_SYS_MAX_UT = "Sys_Max_Ut";
    public static readonly CHAT_LIST = "Chat_List";
    public static readonly CHAT_LIST_MAX_UT = "Chat_List_Ut";
    // ---end

   /**
     * 数据存储
     * @param key
     * @param value 
     */
    public static SetItem(key:string, value:string){
      sys.localStorage.setItem(key, value);
   }
 
   /**
    * 数据获取
    * @param key 
    */
   public static GetItem(key:string):string{
     let value = sys.localStorage.getItem(key);
     return value;
   }
 
   /**
    * 数据删除
    * @param key 
    */
   public static RemoveItem(key:string){    
     sys.localStorage.removeItem(key);
   }
 
}