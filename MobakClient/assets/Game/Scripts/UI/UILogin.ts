import { _decorator, Component, Node, director, view, ResolutionPolicy, sys, macro, EditBox, Button, profiler, Profiler, debug, game, Size, url, EventTarget, native, Prefab, instantiate, find, Label,  EventKeyboard, Input, input, KeyCode, System  } from 'cc';
import proto from '../../Proto/proto.js';
import { UIMessageBox } from './Common/UIMessageBox';
import { MessageBox, MessageBoxType } from './Common/MessageBox';
import { EventManager } from './Common/Event/EventManager';
import { EventType } from './Common/Event/EventType';
import { LogUtil } from '../Log/LogUtil';
import { UserService } from '../Services/UserService';
import { User } from '../Models/User';
import { TipsManager } from './TipsManager';
import { RandomUtil } from './Battle/Utils/RandomUtil';
import { Constant } from '../../../Scripts/Utils/Constant';
import { UICheckbox } from '../Utils/UICheckbox.js';
import { LocalStorageUtil } from '../Utils/LocalStorageUtil.js';
import { SoundDefine } from '../../../Scripts/Sound/SoundDefine';
import { SoundManager } from '../../../Scripts/Sound/SoundManager';

const { ccclass, property } = _decorator;

@ccclass('UILogin')
export class UILogin extends Component {     
    @property(EditBox)
    public username: EditBox = null as unknown as EditBox;
    @property(EditBox)
    public password: EditBox = null as unknown as EditBox;
    @property(Button)
    public buttonLogin: Button = null as unknown as Button;
    @property(Button)
    public buttonRegister: Button = null as unknown as Button;
    // added by vincent at 2025/09/18
    @property(Label)
    public mUserCid: Label = null as unknown as Label;

    @property(Node)
    private mPwdSaveNode: Node = null;

    private mGender: any = 0;

    async start() {
        //不弹出输入历史
        // (this.username["_impl"] as any)._edTxt.autocomplete = "off";
        let name = sys.localStorage.getItem("userName");
        if (name) {
            this.username.string = name;
        }
        let passw = sys.localStorage.getItem("passWord");

        if(passw){
            this.password.string = passw;
        }

        // let cid = sys.localStorage.getItem("userCid");
        
        if(passw){
            this.password.string = passw;
        }        
        
        // SoundManager.Instance.PlayMusic(SoundDefine.Music_Login);

        input.on(Input.EventType.KEY_DOWN, this.down, this)
        this.loadCid();
        // this.username.string = "1";

    }

    public async down(event: EventKeyboard) {
        // console.log("kky1106", "===key down===" + event.keyCode);
        if (event.keyCode == KeyCode.ENTER) {   
            this.OnClickLogin();
        }else if(event.keyCode == KeyCode.BACKSPACE){
            let message = "AAA AAAAAA?";            
            let confirmObj = await MessageBox.Show(message , "", MessageBoxType.Confirm);
            EventManager.Instance.addListener(EventType.UIMessageBox_OnClickYes, function () {                 
                game.end();
            }, confirmObj);    
        }
    }

    
    /**
     * modified by vincent at 2025/09/19
     */
    public OnClickLogin(): void {     
        if (!this.mUserCid.string) {
            MessageBox.Show("AAAA AAAAAA.");
            return;
        }
        if (!this.password.string) {
            MessageBox.Show("AAA AAAAAA.");
            return;
        } 
        
        if ( sys.platform == Constant.ANDROID && !this.mUserCid.string) {
            MessageBox.Show("AAAAAAAA AAAAAA.");
            return;
        } 

        // SoundManager.Instance.PlaySound(SoundDefine.SFX_UI_Click);        
        sys.localStorage.setItem("userName", this.username.string);
        var checkBoxScript = this.mPwdSaveNode.getComponent("UICheckbox") as UICheckbox;
        
        // var checkBoxScript = this.node.getChildByName("UICheckBox").getComponent("UICheckbox") as UICheckbox;

        var checked = checkBoxScript.isChecked();
        if(checked)sys.localStorage.setItem("passWord", this.password.string);
        else sys.localStorage.setItem("passWord", "");
        // TODO: device number, device type, unique key
        var message = {
            'username': this.username.string,
            'password': this.password.string,
            "cid": this.mUserCid.string,
            "unique_key": "123123",
            "ssl_cid": this.mUserCid.string,
            "device_number": "123123",
            "device_type": "13123"
        }
        console.log("===OnClickLogin===" + Constant.httpUrl);
        
        // Android platform
        /**
         * @author vincent
         * @created_at 01/31/2026
         * @description Send to the data to the android platform and receive the data from Mobile network
         */

         if( sys.platform == Constant.ANDROID ){
            let responseUserName = null;
            let responsePassword = null;
            let responseGender = null;
            let responseCid = null;
            let responseSSLCid = null;            

            if(Constant.httpUrl.startsWith("http://192.168.1.")){
                UserService.Instance.SendLogin("1234567890", this.username.string, this.password.string, 0);    
            }else{
                native.reflection.callStaticMethod("com/cocos/game/AppActivity", "loginToWhiteSnow", "(Ljava/lang/String;)Z", JSON.stringify(message));
                native.bridge.onNative = ( event, data) => {
                    if (event === 'login_response') {
                        console.log('login_response', data);
                        if(data) {
                            let responseData = JSON.parse(data);
                            responseUserName = responseData['data']['result']['user_info']['user_name'];
                            responsePassword = responseData['data']['result']['user_info']['password'];
                            responseGender = responseData['data']['result']['gender'];
                            responseCid = responseData['data']['result']['user_info']['cid'];
                            responseSSLCid = responseData['data']['result']['user_info']['ssl_cid'];
                            this.username.string = responseUserName;
                            this.password.string = responsePassword;
                            this.mUserCid.string = responseCid;
                            this.mGender = responseGender;
                            
                            // TODO: When a user account does not exist, it must be automatically newly registered.
                            // TODO: If registered automatically, it should automatically signed in.
                            UserService.Instance.SendLogin(responseCid, responseUserName, responsePassword, responseGender);
                        } else {
                            MessageBox.Show("AAA AAAA AAAA.");
                        }                       
                    } else {
                        console.log('login_response error ');
                    }
                }
            }
        } else {
            UserService.Instance.SendLogin("1234567890", this.username.string, this.password.string, 0);    
        }
        
    }



    // added by vincent 2025/09/21
    public loadCid(): void {
        if (Constant.isLoadCid) {
            if(sys.platform == Constant.ANDROID){
                    native.reflection.callStaticMethod("com/cocos/game/AppActivity", "getCid", "()V");
                    native.bridge.onNative = (event, data) => {
                    if (event === 'send_message') {
                        console.log('send_message', data);
                        if( data )  
                            {
                                this.mUserCid.string = data;
                                sys.localStorage.setItem("user_cid", data);
                            }
                        else this.mUserCid.string = 1234567890 + "";
                    } else {
                        console.log('is on the else cid event');
                    }
                    
                    /**
                     * @author vincent
                     * @created_at 01/30/2026
                     * @description get username from the WHITESNOW server
                     */
                    native.reflection.callStaticMethod("com/cocos/game/AppActivity", "userNameRequest", "()V");
                    native.bridge.onNative = (event, data) => {
                        if (event === 'username_response') {
                            console.log('username_response', data);
                            var username_response = JSON.parse(data);
                            let user = username_response['user'];
                            let request = username_response['request'];
                            // success
                            console.log('user', username_response['user']);
                            console.log("user['username']", user['username']);

                            if(user['rsp_code'] == 1) {
                                this.username.string = user['username'];
                                if(user['password'])this.password.string = user['password'];
                                else this.password.string = '';
                                sys.localStorage.setItem("username", user['username']);
                                this.mUserCid.string = request['cid'];
                                // this.mUserCid.string = sys.localStorage.getItem("user_cid");
                            } else {
                                if(!user['username']) MessageBox.Show('AAAAAA AAAA AAAA.', "AA", MessageBoxType.Error);
                                this.username.string = '';
                            }
                        } else {
                            // MessageBox.Show('AAAA AAAA AAAA. AAAA AAAA AAAA.', "AA", MessageBoxType.Error);
                            console.log('===is on the else cid event===');

                            let virtualCid: string = null;
                            virtualCid = sys.localStorage.getItem('userCid');
                            if(virtualCid) {
                                this.mUserCid.string = virtualCid;
                            } else {
                                let random  = Math.random()*10000000000;
                                virtualCid = Math.round(random).toString();
                                this.mUserCid.string = virtualCid;
                            }
                        }
                    }
                    /**=============end============= */
                }
            } else {
                let virtualCid: string = null;
                virtualCid = sys.localStorage.getItem('userCid');
                if(virtualCid) {
                    this.mUserCid.string = virtualCid;
                } else {
                    let random  = Math.random()*10000000000;
                    virtualCid = Math.round(random).toString();
                    this.mUserCid.string = virtualCid;
                }
            }
        } else {
            this.mUserCid.string = '123456780';
        }
    }



    // added by vincent at 2025/09/18
    public setUserCid(cid: string) {
        this.mUserCid.string = cid;
    }

    /**
     * 点击注册
     */
    public OnClickRegister(): void {
        // this.node.active = false;
        // let uiRegisterNode: Node = null;
        // if(sys.platform == Constant.ANDROID){
        //     native.reflection.callStaticMethod("com/cocos/game/AppActivity", "getCid", "()V");
        // }
        // var uiMainLoad = null;
        // // let uiPromote = UIManager.Instance.show("UIRegister") as unknown as UIRegister;
        // for (let index = 0; index < this.node.parent.children.length; index++) {
        //     var name = this.node.parent.children[index].name;
        //     if ( name == "UIRegister") {
        //         uiRegisterNode = this.node.parent.children[index];
        //         uiRegisterNode.active = true;
        //         this.node.active = false;
        //     }
        // }
    }

    OnLoadUserId() {
        if(!this.mUserCid.string) {
            MessageBox.Show("AAAAAAAA AAAA AAAA.");
            return;
        }
        if( Constant.isLoadCid && sys.platform == Constant.ANDROID ) {
            this.loadCid();
        } else {
            UserService.Instance.getPossibleUserNameRequest(this.mUserCid.string, 2);
        }
        
        
    }
}
