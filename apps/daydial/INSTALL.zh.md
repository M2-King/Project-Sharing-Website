支持 iPhone 和 iPad（iOS 17 及以上）、Mac（macOS 11 及以上，Apple 芯片和 Intel 都可以）以及 Windows（64 位）。

## iOS

iPhone 和 iPad 用同一个 **.ipa**。它没有签名，需要用你自己的签名工具安装。

{{ block ios-sideload }}

**以后自动收到更新：** 如果你的签名工具支持「源 / Source」（AltStore、SideStore、ESign、Feather 等），把下面这个地址加进去，有新版本时会提示你。重新签名安装新版本，数据会保留。

```
https://github.com/M2-King/daydial-releases/releases/latest/download/source.json
```

## macOS

1. 下载 **.dmg** 并打开。
2. 把 **DayDial** 拖到 **应用程序** 文件夹。

{{ block macos-gatekeeper }}

也可以打开「终端」运行下面这一行，然后正常打开应用：

```bash
xattr -cr /Applications/DayDial.app
```

**更新：** 有新版本时，应用里会出现 **更新并重启**，点一下即可。

## Windows

1. 下载 **Setup.exe** 并运行。安装向导是中文的。
2. 只安装给当前用户，不需要管理员权限，会添加开始菜单和桌面快捷方式。

{{ block windows-smartscreen }}

**更新：** 有新版本时，应用里会出现 **更新并重启**，点一下即可。
