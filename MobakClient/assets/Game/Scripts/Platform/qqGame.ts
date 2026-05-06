import { view } from "cc";
import { Constant } from "db://assets/Scripts/Utils/Constant";
import { UserService } from "../Services/UserService";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { UIMessageBox } from "../UI/Common/UIMessageBox";
import { TipsManager } from "../UI/TipsManager";

export class qqGame {
  public static username: String = '';
  public static avatarUrl: String = '';

  public static Login() {
    let qq = window['qq'];
    qq.login({
      success(res) {
        if (res.code) {
          //console.log('qq登录获取: code=' + res.code)
          const resInfo = qq.getSystemInfoSync();
          //console.log('qq设备机型: model=' + resInfo.brand + ' ' + resInfo.model);
          //发起网络请求
          qq.request({
            url: Constant.httpUrl + 'AppletsController/qqLogin',
            data: {
              code: res.code,
              model: resInfo.brand + ' ' + resInfo.model
            },
            method: 'POST',
            header: {
              'content-type': 'application/json'
            },
            success(res) {
              let openId = res.data.data;
              //console.log('qqLogin 返回：' + openId);
              if (openId) {
                UserService.Instance.SendLoginByOpenId(openId, '', '', 1);
                // let callback = (username, avatarUrl) => {
                //   //回调请求登陆
                //   UserService.Instance.SendLoginByOpenId(openId, username, avatarUrl, 1);
                // }
                // WxGame.LoginCallback(qq, callback);
              } else {
                MessageBox.Show('获取openId, 请重新进入', "错误", MessageBoxType.Error);
              }
            }
          })
        } else {
          //console.log('登录失败！' + res.errMsg)
        }
      },
      fail() {
        //console.log('qq.login fail');
      }
    })
  }

  public static qqMsgCheck(uid: number, content: string, callback: any): void {
    let qq = window['qq'];
    //发起网络请求
    qq.request({
      url: Constant.httpUrl + 'AppletsController/wxMsgCheck',
      data: {
        uid: uid,
        content: content
      },
      method: 'POST',
      header: {
        'content-type': 'application/json'
      },
      success(res) {
        let resultCode = res.data.resultCode;
        //console.log('wxMsgCheck 返回：' + resultCode);
        if (resultCode == 200) {
          callback(content);
        }else{
          TipsManager.Instance.showTips('AAA AAA AAAAAA!');
        }
      }
    })
  }

  //同步微信昵称和头像
  public static getqqNameAvatar() {
    let qq = window['qq'];
    let callback = (username, avatarUrl) => {
      //回调请求改名
      UserService.Instance.SendUpdateNickName(username, avatarUrl);
    }
    qqGame.LoginCallback(qq, callback);
  }

  public static LoginCallback(qq: any, callback: any): void {
    let sysInfo = view.getVisibleSize();
    let width = sysInfo.width;
    let height = sysInfo.height;
    qq.getSetting({
      success(res) {
        //console.log("res.authSetting:" + res.authSetting);
        if (res.authSetting["scope.userInfo"]) {
          //console.log("用户已授权");
          qq.getUserInfo({
            success(res) {
              if (callback) {
                callback(res.userInfo.nickName, res.userInfo.avatarUrl);
              }
            }
          });
        }
        else {
          //console.log("用户未授权");
          MessageBox.Show("请同意获取用户信息", "请求授权");
          //用户未授权的话，全屏覆盖一个按钮，用户点击任意地方都会触发onTap()，弹出授权界面
          let button = qq.createUserInfoButton({
            type: 'text',
            text: '',//不显示文字
            style: {
              left: 0,
              top: 0,
              width: width,
              height: height,
              lineHeight: 40,
              backgroundColor: '#00000000',//设置按钮透明
              color: '#ffffff',
              textAlign: 'center',
              fontSize: 16,
              borderRadius: 4,
              borderColor: '#00000000',
              borderWidth: 0
            },
            withCredentials: false
          });
          button.onTap(
            (res) => {
              if (res.userInfo) {
                MessageBox.OnClickYes();
                if (callback) {
                  callback(res.userInfo.nickName, res.userInfo.avatarUrl);
                }
                button.destroy();//此时删除按钮
              }
              else//说明用户点击 不允许授权的按钮
              {
                //console.log('用户拒绝授权');
                //用户不允许授权的话不删除按钮，阻止进入游戏
                button.destroy();
              }
            }
          );
        }
      }
    });
  }



}