plugins { id("com.android.application") }

android {
    namespace = "com.tigresbeisbol.mobile"
    compileSdk = 35

    defaultConfig {
        minSdk = 23
        targetSdk = 35
        versionCode = 4
        versionName = "1.0.3"
    }

    flavorDimensions += "app"
    productFlavors {
        create("analizador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.analizador"
            versionCode = 10
            versionName = "vp0.0.10"
            resValue("string", "app_name", "Tigres Analizador Prueba vp0.0.10")
            buildConfigField("String", "START_URL", "\"file:///android_asset/www/index.html\"")
        }
        create("narrador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.narrador"
            versionCode = 12
            versionName = "vp0.1.2"
            resValue("string", "app_name", "Tigres Narrador PRUEBA vp0.1.2")
            buildConfigField("String", "START_URL", "\"file:///android_asset/www/narrador/index.html\"")
        }
    }

    buildTypes {
        getByName("debug") {
            // Identificadores exclusivos: no sustituyen instalaciones anteriores.
            applicationIdSuffix = ".prueba213"
        }
    }

    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// Iconos de escritorio específicos para cada variante de la aplicación.
