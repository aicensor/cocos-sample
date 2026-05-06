import { _decorator, Button, Component, EditBox, find, instantiate, Label, native, Node, Prefab, sys, url } from 'cc';
import { Constant } from '../../../../Scripts/Utils/Constant';
import { UICheckbox } from '../../Utils/UICheckbox';
import { UIRegisterItem } from './UIRegisterItem';
import { MessageBox } from '../Common/MessageBox';
import { UserService } from '../../Services/UserService';
import { NetClient } from '../../Network/NetClient';
import { CommentService } from '../../Services/CommentService';
import { EventManager } from '../Common/Event/EventManager';
import { EventType } from '../Common/Event/EventType';
import { Loading } from '../Common/Loading';

const { ccclass, property } = _decorator;

@ccclass('UIRegister')
export class UIRegister extends Component {

    private closeFunc?: any;
    active: boolean;

    @property(Label)
    private mUserCid: Label = null as unknown as Label;

    @property(UIRegisterItem)
    private mUserName: UIRegisterItem = null as unknown as UIRegisterItem;

    @property(UIRegisterItem)
    private mUserBirthday: UIRegisterItem = null as unknown as UIRegisterItem;

    @property(UIRegisterItem)
    private mUserPassword: UIRegisterItem = null as unknown as UIRegisterItem;

    @property(UIRegisterItem)
    private mUserConfirmPassword: UIRegisterItem = null as unknown as UIRegisterItem;

    @property(Node)
    private mMale: Node = null as unknown as Node;

    @property(Node)
    private mFemale: Node = null as unknown as Node;

    @property(Label)
    private mUserId: Label = null as unknown as Label;

    public init(callback): void {
      this.closeFunc = callback;
      if(callback != null){
          // callback();
      }
    }

    @property(Node)
    public mContentNode: Node;

    // added by vincent at 2025/09/19
    start() {
      if(sys.platform == Constant.ANDROID){
      native.bridge.onNative = (event, data) => {
        if (event === 'send_message') {
          //console.log("===cid : " + data + "===");
          this.mUserCid.string = data;
          }
        }
      }
     
    }

    protected onLoad(): void {
      EventManager.Instance.addListener(EventType.OnUserNameListInit, this.OnUserNameListInit, this);
      EventManager.Instance.addListener(EventType.OnRegisterUIDiable, this.onClickCancel, this);
    }

    setUserCid(cid: any) {

    }

    // added by vincent at 2025/09/21
    changeGender(event: any, index: number) {
      //console.log("===index===");
      if(index == 1){
         this.mMale.active = true;
         this.mFemale.active = false; 
      }else {
        this.mMale.active = false;
        this.mFemale.active = true;
      }
      // this.mMale.active = !this.mMale.active
      // this.mFemale.active = !this.mFemale.active
    }

    // added by vincent 2025/09/21
    public loadCid(): void {
      if(sys.platform == Constant.ANDROID){
          native.reflection.callStaticMethod("com/cocos/game/AppActivity", "getCid", "()V");
          native.bridge.onNative = (event, data) => {
          if (event === 'send_message') {
              // this.mUserCid.string = Math.floor(Math.random() * 9000000000) + 1000000000 + "";
              this.mUserCid.string = data;
            }
          }
      } else {                    
        let random  = Math.random()*10000000000;
        let virtualCid = Math.round(random).toString();
        this.mUserCid.string = virtualCid;
        sys.localStorage.setItem("userCid", virtualCid);
      }
    }   

    

    update(deltaTime: number) {
      
    }

    private onClickRegister(): void{
      var cid = this.mUserCid.string;
      var userName = this.mUserName.getValue();
      var birthday = this.mUserBirthday.getValue();
      var password = this.mUserPassword.getValue();
      var confirmPassword = this.mUserConfirmPassword.getValue();
      let userId = this.mUserId.string;
      let isMale = true;
      if( !cid ) {
          MessageBox.Show("AAAAAAAA AAAAAA.");
          return;
      } 
      if( !userName ) {
          MessageBox.Show("AAAAAA AAAAAA.");
          return;
      } 
      if( !birthday ) {
          MessageBox.Show("AAAAA AAAAAA.");
          return;
      } 
      if( !userId ) {
          MessageBox.Show("AAAAAA AA AAAA.");
          return;
      } 
      if( !password ) {
          MessageBox.Show("AAA AAAAAA.");
          return;
      } 
      if( !confirmPassword ) {
          MessageBox.Show("AAAAA AAAAAA.");
          return;
      } 
      if( password != confirmPassword) {
        MessageBox.Show("AAA AAAA AAAA.");
        return;
      }
      
      if(this.mFemale) isMale = false;
      
      console.log("===vincnet: cid====", cid);
      console.log("===vincnet: userName====", userName);
      console.log("===vincnet: userId====", userId);
      console.log("===vincnet: birthday====", birthday);
      console.log("===vincnet: isMale====", isMale);
      console.log("===vincnet: password====", password);
      UserService.Instance.SendRegister( this.mUserCid.string, userName, userId, birthday, isMale, password);
      sys.localStorage.setItem("userName", userId);
    }

    private onClickCancel(): void {
      var uiComponet = null;
      for (let index = 0; index < this.node.parent.children.length; index++) {
        if ( this.node.parent.children[index].name == "UILogin") {
          uiComponet = this.node.parent.children[index];
          uiComponet.active = true;
          this.node.active = false;
        }
      }
    }

    // AAAAAAA clickAA AAAA AAA usernamelistA backendAAA AAAA AAA AA
    // added by vincent at 2025/10/15
    private getPossibleUserNameList() {
      
      if(!this.mUserCid.string) {
        MessageBox.Show("AAAAAAAA AAAA AAAA.");
        return;
      }

      var username = this.mUserName.getValue();
      if(!username) {
        MessageBox.Show("AAA AAAA AAAA.");
        return;
      }

      // Added by kky1106 (AAA AAA AAAAAAAA AA.)      
      let result = "";
      for (let i = 0; i < username.length; i++) {
        var code = username.charCodeAt(i);
        if(code < 44032 || code > 55200 || username.length == 1 || username.length > 4){
          MessageBox.Show("AAAAA AA AAAA.\n(A:AAA)");
          return;
        }
        result += `${username.charCodeAt(i).toString()}, `;
      }
      // MessageBox.Show("AA: " + result);
      // ---end

      var birth = this.mUserBirthday.getValue();
      if(!birth) {
        MessageBox.Show("AAAAA AAAA AAAA.");
        return;
      }
      
       // Added by kky1106 (AAAAAAAAA.)      
       if(!this.validBirth(birth)){
        MessageBox.Show("AAAAA AA AAAA.\n(A:1990.1.1.)");
        return;
       }

      //  MessageBox.Show("AA, AA: " + username + " : " + birth);
      //  return;  
      // ---end

      UserService.Instance.getPossibleUserNameRequest(this.mUserCid.string, 1, this.mUserName.getValue(), birth);
    }

    // Added by kky1106
    private validBirth(param: string){
      var arr = param.split(".");
      
      if(arr.length != 4)return false;

      var year = arr[0];

      var yearInt = parseInt(year);      
      var nowDate = new Date();
      if(yearInt == NaN || yearInt < 1900 || yearInt > nowDate.getFullYear() - 15){
         return false; 
      }

      var month = arr[1];
      
      if(month.startsWith("0"))return false;

      var monthInt = parseInt(month);
      if(monthInt == NaN)return false;
      if(monthInt < 1 || monthInt > 12)return false;

      var date = arr[2];
      if(date.startsWith("0"))return false;

      var dateInt = parseInt(date);
      if(dateInt == NaN)return false;
      if(!this.validDate(monthInt, dateInt))return false;

      if(arr[3].length != 0)return false;
      return true;
    }

    private validDate(month: number, date: number){
      var endDate = 30;
      if(month == 1 || month == 3 || month == 5 || month == 7 || month == 8 || month == 10 || month == 12)endDate = 31;
      if(month == 2)endDate = 28;
      
      if(date > 0 && date <= endDate)return true;
      return false;
    }
    // ---end

    /**
     * 
     * @param param 
     */
    public OnUserNameListInit(param: any) {
      let res = param[0];
      let nameList = res['userNameList'];
      if(param) {
        this.mUserId.string = nameList[0];
      }
    }
}


