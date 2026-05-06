import { view } from "cc";
import { Constant } from "db://assets/Scripts/Utils/Constant";
import { UserService } from "../Services/UserService";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";
import { UIMessageBox } from "../UI/Common/UIMessageBox";
import { TipsManager } from "../UI/TipsManager";

export class WxGame {
  public static username: String = '';
  public static avatarUrl: String = '';

  public static Login() {
    let wx = window['wx'];
    wx.login({
      success(res) {
        if (res.code) {
          //console.log('微信登录获取: code=' + res.code)
          const resInfo = wx.getSystemInfoSync();
          //console.log('微信设备机型: model=' + resInfo.brand + ' ' + resInfo.model);
          //发起网络请求
          wx.request({
            url: Constant.httpUrl + 'AppletsController/wxLogin',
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
              //console.log('wxLogin 返回：' + openId);
              if (openId) {
                UserService.Instance.SendLoginByOpenId(openId, '', '', 0);
                // let callback = (username, avatarUrl) => {
                //   //回调请求登陆
                //   UserService.Instance.SendLoginByOpenId(openId, username, avatarUrl, 0);
                // }
                // WxGame.LoginCallback(wx, callback);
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
        //console.log('wx.login fail');
      }
    })
  }

  public static wxMsgCheck(uid: number, content: string, callback: any): void {
    let wx = window['wx'];
    //发起网络请求
    wx.request({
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
          TipsManager.Instance.showTips('AㅇAA AAA AAAAAA!');
        }
      }
    })
  }

  //同步微信昵称和头像
  public static getWxNameAvatar() {
    let wx = window['wx'];
    let callback = (username, avatarUrl) => {
      //回调请求改名
      UserService.Instance.SendUpdateNickName(username, avatarUrl);
    }
    WxGame.LoginCallback(wx, callback);
  }

  public static LoginCallback(wx: any, callback: any): void {
    let sysInfo = view.getVisibleSize();
    let width = sysInfo.width;
    let height = sysInfo.height;
    wx.getSetting({
      success(res) {
        //console.log("res.authSetting:" + res.authSetting);
        if (res.authSetting["scope.userInfo"]) {
          //console.log("用户已授权");
          wx.getUserInfo({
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
          let button = wx.createUserInfoButton({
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